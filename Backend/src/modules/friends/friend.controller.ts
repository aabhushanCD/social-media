import { UnauthorizedError } from "../../shared/errors/app-error.js";
import { assertObjectId } from "./friend.validation.js";

export const createFriendController = ({ friendService }) => {
  const getActorId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }

    return req.userId;
  };

  return {
    async getAllFriends(req, res) {
      const friends = await friendService.listFriends(getActorId(req));

      return res.status(200).json({
        success: true,
        friend: friends,
      });
    },

    async getAllRequests(req, res) {
      const requests = await friendService.listReceivedRequests(
        getActorId(req),
      );

      return res.status(200).json({
        success: true,
        receivedRequest: requests,
      });
    },

    async sendRequest(req, res) {
      const targetId = assertObjectId(req.params.toId, "target user id");

      await friendService.sendRequest({
        actorId: getActorId(req),
        targetId,
      });

      return res.status(200).json({
        success: true,
        message: "Friend request sent successfully",
      });
    },

    async acceptRequest(req, res) {
      const friendId = assertObjectId(req.params.friendId, "friend user id");

      await friendService.acceptRequest({
        actorId: getActorId(req),
        friendId,
      });

      return res.status(200).json({
        success: true,
        message: "Friend request accepted successfully",
      });
    },

    async getAllUsers(req, res) {
      const users = await friendService.listAddableUsers(getActorId(req));

      return res.status(200).json({
        success: true,
        users,
      });
    },
  };
};
