import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BellOff, CheckCheck, Loader2, X } from "lucide-react";

import { useNotifications } from "./NotificationsProvider";
import NotificationData from "./components/NotificationData";

const Notification = ({ onClose }) => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markingAll,
    refresh,
    markRead,
    markAllRead,
    removeNotification,
  } = useNotifications();
  const [filter, setFilter] = useState("all");

  const filtered =
    filter === "unread"
      ? notifications.filter((item) => !item.isRead)
      : notifications;

  const handleOpen = (item) => {
    markRead(item._id);
    onClose?.();

    if (item.postId) {
      navigate(`/post/${item.postId}`);
    }
  };

  return (
    <div className="fixed left-4 right-4 top-[73px] z-[90] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[380px]">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Notifications</h2>
          <p className="text-xs text-gray-500">{unreadCount} unread</p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Mark all notifications as read"
            aria-busy={markingAll}
            title="Mark all as read"
            disabled={unreadCount === 0 || markingAll}
            className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40"
            onClick={markAllRead}
          >
            {markingAll ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}
          </button>
          <button
            type="button"
            aria-label="Close notifications"
            className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 border-b border-gray-100 px-3 py-2">
        {[
          { key: "all", label: "All", count: notifications.length },
          { key: "unread", label: "Unread", count: unreadCount },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === tab.key
                ? "bg-blue-50 text-blue-700"
                : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            }`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
            <span className="ml-1.5 text-[10px] opacity-70">{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="max-h-[420px] divide-y divide-gray-100 overflow-y-auto">
        {loading ? (
          <div className="space-y-4 p-4" aria-hidden="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex gap-3">
                <div className="h-9 w-9 animate-pulse rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-4/5 animate-pulse rounded bg-gray-200" />
                  <div className="h-2.5 w-1/3 animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-600">{error}</p>
            <button
              type="button"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              onClick={() => refresh()}
            >
              <Loader2 size={13} />
              Retry
            </button>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((item) => (
            <NotificationData
              key={item._id}
              item={item}
              compact
              onOpen={handleOpen}
              onDelete={(notification) => removeNotification(notification._id)}
            />
          ))
        ) : (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <BellOff size={18} />
            </span>
            <p className="mt-3 text-sm font-medium text-gray-700">
              {filter === "unread"
                ? "No unread notifications"
                : "All caught up"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              New activity will appear here.
            </p>
          </div>
        )}
      </div>

      <Link
        to="/notification"
        onClick={onClose}
        className="flex items-center justify-center gap-1.5 border-t border-gray-100 px-4 py-3 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
      >
        View all notifications
        <ArrowRight size={13} />
      </Link>
    </div>
  );
};

export default Notification;
