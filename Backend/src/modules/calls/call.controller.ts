import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createCallController = ({ callService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }

    return req.userId;
  };

  return {
    async getIceServers(_req, res) {
      return res.status(200).json({
        success: true,
        iceServers: callService.getIceServers(),
      });
    },

    async getHistory(req, res) {
      const calls = await callService.getHistory(getUserId(req));

      return res.status(200).json({
        success: true,
        calls,
      });
    },

    async getConversationHistory(req, res) {
      const calls = await callService.getConversationHistory(
        getUserId(req),
        req.params.peerId,
      );

      return res.status(200).json({
        success: true,
        calls,
      });
    },
  };
};
