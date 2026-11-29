import type { ClientSession } from "mongoose";
import type { SessionOptions } from "../../shared/types/mongo.js";

const asIdStrings = (values: unknown[] = []) =>
  values.filter(Boolean).map((value) => String(value));

export const createFriendRepository = ({ FriendModel }) => {
  const applySession = (query: any, session?: ClientSession) => {
    if (session) {
      query.session(session);
    }
    return query;
  };

  const findDocument = (userId, session) =>
    applySession(FriendModel.findOne({ userId }), session).lean();

  return {
    async getRelationshipState(
      actorId,
      targetId,
      { session }: SessionOptions = {},
    ) {
      const actor = await findDocument(actorId, session);
      const target = await findDocument(targetId, session);

      const actorFriends = asIdStrings(actor?.allFriends);
      const targetFriends = asIdStrings(target?.allFriends);

      return {
        actor: {
          exists: Boolean(actor),
          allFriends: actorFriends,
          sentRequest: asIdStrings(actor?.sentRequest),
          receivedRequest: asIdStrings(actor?.receivedRequest),
        },
        target: {
          exists: Boolean(target),
          allFriends: targetFriends,
          sentRequest: asIdStrings(target?.sentRequest),
          receivedRequest: asIdStrings(target?.receivedRequest),
        },
        areFriends:
          actorFriends.includes(String(targetId)) ||
          targetFriends.includes(String(actorId)),
      };
    },

    async sendRequest({ actorId, targetId, session }) {
      await FriendModel.findOneAndUpdate(
        { userId: actorId },
        { $addToSet: { sentRequest: targetId } },
        { upsert: true, new: true, session },
      );

      await FriendModel.findOneAndUpdate(
        { userId: targetId },
        { $addToSet: { receivedRequest: actorId } },
        { upsert: true, new: true, session },
      );
    },

    async acceptRequest({ actorId, friendId, session }) {
      await FriendModel.findOneAndUpdate(
        { userId: actorId },
        {
          $addToSet: { allFriends: friendId },
          $pull: {
            receivedRequest: friendId,
            sentRequest: friendId,
          },
        },
        { upsert: true, new: true, session },
      );

      await FriendModel.findOneAndUpdate(
        { userId: friendId },
        {
          $addToSet: { allFriends: actorId },
          $pull: {
            receivedRequest: actorId,
            sentRequest: actorId,
          },
        },
        { upsert: true, new: true, session },
      );
    },

    async getRelatedUserIds(userId) {
      const document = await FriendModel.findOne({ userId })
        .select("allFriends sentRequest receivedRequest blockedFriend")
        .lean();

      if (!document) {
        return [];
      }

      return [
        ...new Set(
          asIdStrings([
            ...(document.allFriends ?? []),
            ...(document.sentRequest ?? []),
            ...(document.receivedRequest ?? []),
            ...(document.blockedFriend ?? []),
          ]),
        ),
      ];
    },

    async listFriends(userId) {
      const document = await FriendModel.findOne({ userId })
        .populate("allFriends", "name email imageUrl")
        .lean();

      return document?.allFriends ?? [];
    },

    async listReceivedRequests(userId) {
      const document = await FriendModel.findOne({ userId })
        .populate("receivedRequest", "name email imageUrl")
        .lean();

      return document?.receivedRequest ?? [];
    },

    async areFriends(userId, targetId) {
      const document = await FriendModel.findOne({ userId })
        .select("allFriends")
        .lean();

      return asIdStrings(document?.allFriends).includes(String(targetId));
    },

    async countFriends(userId) {
      const document = await FriendModel.findOne({ userId })
        .select("allFriends")
        .lean();

      return document?.allFriends?.length ?? 0;
    },

    async listFriendIds(userId) {
      const document = await FriendModel.findOne({ userId })
        .select("allFriends")
        .lean();

      return asIdStrings(document?.allFriends);
    },
  };
};
