import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createSettingsController = ({ settingsService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }

    return req.userId;
  };

  return {
    async getSettings(req, res) {
      const settings = await settingsService.getSettings(getUserId(req));

      return res.status(200).json({
        success: true,
        ...settings,
      });
    },

    async updatePrivacy(req, res) {
      const user = await settingsService.updatePrivacy(
        getUserId(req),
        req.body,
      );

      return res.status(200).json({
        success: true,
        message: "Privacy settings updated",
        user,
      });
    },

    async updateNotifications(req, res) {
      const user = await settingsService.updateNotifications(
        getUserId(req),
        req.body,
      );

      return res.status(200).json({
        success: true,
        message: "Notification settings updated",
        user,
      });
    },
  };
};
