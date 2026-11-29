import { api } from "@/api/axios";

export const getSettings = () => api.get("/settings");

export const updatePrivacy = (data) => api.patch("/settings/privacy", data);

export const updateNotifications = (data) =>
  api.patch("/settings/notifications", data);

export const changePassword = (data) => api.put("/auth/changePassword", data);
