import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createNotificationController = ({ notificationService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async getNotifications(req, res) {
      const notifications = await notificationService.list(getUserId(req));
      return res.status(200).json({ success: true, notifications });
    },

    async markAsRead(req, res) {
      const notification = await notificationService.markRead({
        notificationId: req.params.id,
        receiverId: getUserId(req),
      });

      return res.status(200).json({ success: true, notification });
    },

    async deleteNotification(req, res) {
      await notificationService.delete({
        notificationId: req.params.id,
        receiverId: getUserId(req),
      });

      return res
        .status(200)
        .json({ success: true, message: "Notification deleted" });
    },

    async clearAllNotifications(req, res) {
      await notificationService.clearAll(getUserId(req));
      return res
        .status(200)
        .json({ success: true, message: "All notifications cleared" });
    },
  };
};
