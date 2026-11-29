export const createNotificationRepository = ({ NotificationModel }) => ({
  async create(data) {
    return NotificationModel.create(data);
  },

  async findPopulatedById(notificationId) {
    return NotificationModel.findById(notificationId).populate(
      "senderId",
      "name imageUrl",
    );
  },

  async list(receiverId) {
    return NotificationModel.find({ receiverId })
      .populate("senderId", "name imageUrl")
      .sort({ createdAt: -1 });
  },

  async markRead(notificationId, receiverId) {
    return NotificationModel.findOneAndUpdate(
      { _id: notificationId, receiverId },
      { isRead: true },
      { new: true },
    ).populate("senderId", "name imageUrl");
  },

  async markAllRead(receiverId) {
    return NotificationModel.updateMany(
      { receiverId, isRead: false },
      { $set: { isRead: true } },
    );
  },

  async deleteOne(notificationId, receiverId) {
    return NotificationModel.findOneAndDelete({
      _id: notificationId,
      receiverId,
    });
  },

  async clearAll(receiverId) {
    return NotificationModel.deleteMany({ receiverId });
  },

  async deleteByPost(postId) {
    return NotificationModel.deleteMany({ postId });
  },
});
