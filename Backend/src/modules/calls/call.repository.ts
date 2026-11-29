export const createCallRepository = ({ CallModel }) => ({
  async create(data) {
    return CallModel.create(data);
  },

  async update(callId, updates) {
    return CallModel.findOneAndUpdate(
      { callId },
      { $set: updates },
      { new: true },
    );
  },

  async findForUser(userId, limit = 25) {
    return CallModel.find({
      $or: [{ callerId: userId }, { receiverId: userId }],
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("callerId", "name imageUrl")
      .populate("receiverId", "name imageUrl")
      .lean();
  },

  async findBetweenUsers(userId, peerId) {
    return CallModel.find({
      $or: [
        { callerId: userId, receiverId: peerId },
        { callerId: peerId, receiverId: userId },
      ],
      status: { $in: ["ended", "rejected", "missed", "failed"] },
    })
      .sort({ startedAt: 1 })
      .lean();
  },
});
