import { api } from "@/api/axios";

export const getNotifications = () => {
  return api.get("/notification");
};

export const markNotificationRead = (id) => {
  return api.patch(`/notification/read/${id}`);
};

export const markAllNotificationsRead = () => {
  return api.patch("/notification/read-all");
};

export const deleteNotification = (id) => {
  return api.delete(`/notification/${id}`);
};

export const clearNotifications = () => {
  return api.delete("/notification");
};

// Backward-compatible alias for existing imports.
export const notification = getNotifications;
