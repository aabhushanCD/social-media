import mongoose from "mongoose";

export const createMessageRepository = ({ MessengerModel }) => ({
  async create(data) {
    return MessengerModel.create(data);
  },

  async findById(messageId) {
    return MessengerModel.findById(messageId);
  },

  async findConversation(userId, receiverId) {
    return MessengerModel.find({
      $or: [
        { senderId: userId, receiverId },
        { senderId: receiverId, receiverId: userId },
      ],
      deletedForEveryone: { $ne: true },
      deletedFor: { $ne: userId },
    })
      .select("-deletedFor -deletedForEveryone -deletedAt -deletedBy")
      .sort({ createdAt: 1 });
  },

  async findLatestForUser(userId) {
    const userObjectId = new mongoose.Types.ObjectId(userId);

    return MessengerModel.aggregate([
      {
        $match: {
          $or: [{ senderId: userObjectId }, { receiverId: userObjectId }],
          deletedForEveryone: { $ne: true },
          deletedFor: { $nin: [userObjectId] },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $project: {
          senderId: 1,
          receiverId: 1,
          text: 1,
          media: 1,
          createdAt: 1,
        },
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$senderId", userObjectId] },
              "$receiverId",
              "$senderId",
            ],
          },
          lastMessage: { $first: "$$ROOT" },
        },
      },
      { $sort: { "lastMessage.createdAt": -1 } },
    ]);
  },

  async deleteForUser(messageId, userId) {
    return MessengerModel.findByIdAndUpdate(
      messageId,
      { $addToSet: { deletedFor: userId } },
      { new: true },
    );
  },

  async deleteForEveryone(messageId, userId) {
    return MessengerModel.findByIdAndUpdate(
      messageId,
      {
        $set: {
          deletedForEveryone: true,
          deletedAt: new Date(),
          deletedBy: userId,
          text: "",
          media: null,
        },
      },
      { new: true },
    );
  },
});
