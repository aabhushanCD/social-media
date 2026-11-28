import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createMessageController = ({ messageService, userService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async getMessages(req, res) {
      const messages = await messageService.getConversation({
        userId: getUserId(req),
        receiverId: req.params.receiverId,
      });

      return res.status(200).json({
        success: true,
        messages,
      });
    },

    async sendMessage(req, res) {
      const newMessage = await messageService.send({
        userId: getUserId(req),
        receiverId: req.params.receiverId,
        text: req.body.text,
        file: req.file,
      });

      return res.status(200).json({
        success: true,
        message: "Message sent successfully",
        newMessage,
      });
    },

    async getAllUsers(req, res) {
      const users = await userService.listOtherUsers(getUserId(req));
      return res.status(200).json({ success: true, users });
    },
  };
};
