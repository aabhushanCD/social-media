import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/authContext";
import { useNotify } from "@/features/notification/NotificationStore";

import {
  clearNotifications,
  deleteNotification as deleteNotificationApi,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notification.service";

const NotificationsContext = createContext(null);

export const NotificationsProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const socket = useNotify();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    setError("");

    try {
      const response = await getNotifications();
      setNotifications(response.data.notifications ?? []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not load your notifications.",
      );
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentUser?.userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    loadNotifications();
  }, [currentUser?.userId, loadNotifications]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const handleNotification = (incoming) => {
      if (!incoming?._id) {
        return;
      }

      setNotifications((previous) => {
        const existingIndex = previous.findIndex(
          (item) => item._id === incoming._id,
        );

        if (existingIndex >= 0) {
          const next = [...previous];
          next[existingIndex] = { ...previous[existingIndex], ...incoming };
          return next;
        }

        return [incoming, ...previous];
      });
    };

    const handleReconnect = () => {
      loadNotifications({ silent: true });
    };

    socket.on("notification", handleNotification);
    socket.on("connect", handleReconnect);

    return () => {
      socket.off("notification", handleNotification);
      socket.off("connect", handleReconnect);
    };
  }, [loadNotifications, socket]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications],
  );

  const markRead = useCallback(
    async (id) => {
      const target = notifications.find((item) => item._id === id);

      if (!target || target.isRead) {
        return;
      }

      try {
        const response = await markNotificationRead(id);
        const updated = response.data.notification;

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === id
              ? { ...item, ...(updated ?? {}), isRead: true }
              : item,
          ),
        );
      } catch (requestError) {
        toast.error(
          requestError.response?.data?.message ||
            "Could not mark the notification as read.",
        );
      }
    },
    [notifications],
  );

  const markAllRead = useCallback(async () => {
    if (unreadCount === 0 || markingAll) {
      return;
    }

    const unreadIds = new Set(
      notifications.filter((item) => !item.isRead).map((item) => item._id),
    );

    setMarkingAll(true);
    setNotifications((previous) =>
      previous.map((item) =>
        unreadIds.has(item._id) ? { ...item, isRead: true } : item,
      ),
    );

    try {
      await markAllNotificationsRead();
      toast.success("All notifications marked as read.");
    } catch (requestError) {
      setNotifications((previous) =>
        previous.map((item) =>
          unreadIds.has(item._id) ? { ...item, isRead: false } : item,
        ),
      );
      toast.error(
        requestError.response?.data?.message ||
          "Could not mark all notifications as read.",
      );
    } finally {
      setMarkingAll(false);
    }
  }, [markingAll, notifications, unreadCount]);

  const removeNotification = useCallback(async (id) => {
    try {
      await deleteNotificationApi(id);
      setNotifications((previous) =>
        previous.filter((item) => item._id !== id),
      );
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Could not delete the notification.",
      );
    }
  }, []);

  const clearAll = useCallback(async () => {
    try {
      await clearNotifications();
      setNotifications([]);
      toast.success("Notifications cleared.");
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Could not clear notifications.",
      );
    }
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      markingAll,
      refresh: loadNotifications,
      markRead,
      markAllRead,
      removeNotification,
      clearAll,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      markingAll,
      loadNotifications,
      markRead,
      markAllRead,
      removeNotification,
      clearAll,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationsProvider",
    );
  }

  return context;
};
