import { withTransaction } from "../../shared/db/with-transaction.js";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { mapFriendList, mapRequestList } from "./friend.mapper.js";
import {
  assertCanAcceptRequest,
  assertCanSendRequest,
} from "./friend.policy.js";
import { assertObjectId } from "./friend.validation.js";
import type { AcceptFriendInput, FriendRequestInput } from "./friend.types.js";

export const createFriendService = ({ friendRepository, userService }) => {
  const assertTargetExists = async (userId) => {
    const user = await userService.getById(userId);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    return user;
  };

  return {
    async listFriends(actorId) {
      const friends = await friendRepository.listFriends(actorId);
      return mapFriendList(friends);
    },

    async listReceivedRequests(actorId) {
      const requests = await friendRepository.listReceivedRequests(actorId);
      return mapRequestList(requests);
    },

    async listAddableUsers(actorId) {
      const excludedIds = await friendRepository.getRelatedUserIds(actorId);
      return userService.listUsersExcluding(actorId, excludedIds);
    },

    async countFriends(actorId) {
      return friendRepository.countFriends(actorId);
    },

    async listFriendIds(actorId) {
      return friendRepository.listFriendIds(actorId);
    },

    async areFriends(actorId, targetId) {
      return friendRepository.areFriends(actorId, targetId);
    },

    async sendRequest({ actorId, targetId }: FriendRequestInput) {
      assertObjectId(targetId, "target user id");

      if (String(actorId) === String(targetId)) {
        throw new ValidationError("Cannot send a friend request to yourself");
      }

      await assertTargetExists(targetId);

      const targetPreferences = await userService.getPreferences(targetId);

      if (!targetPreferences.privacy.allowFriendRequests) {
        throw new ForbiddenError("This user is not accepting friend requests");
      }

      return withTransaction(async (session) => {
        const state = await friendRepository.getRelationshipState(
          actorId,
          targetId,
          { session },
        );

        assertCanSendRequest(state, targetId);

        await friendRepository.sendRequest({
          actorId,
          targetId,
          session,
        });

        return { actorId, targetId };
      });
    },

    async acceptRequest({ actorId, friendId }: AcceptFriendInput) {
      assertObjectId(friendId, "friend user id");

      if (String(actorId) === String(friendId)) {
        throw new ValidationError("Cannot accept your own friend request");
      }

      await assertTargetExists(friendId);

      return withTransaction(async (session) => {
        const state = await friendRepository.getRelationshipState(
          actorId,
          friendId,
          { session },
        );

        assertCanAcceptRequest(state, friendId);

        await friendRepository.acceptRequest({
          actorId,
          friendId,
          session,
        });

        return { actorId, friendId };
      });
    },
  };
};
