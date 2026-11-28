export const createMessageRepository = ({ MessengerModel }) => ({
  async create(data) {
    return MessengerModel.create(data);
  },

  async findConversation(userId, receiverId) {
    return MessengerModel.find({
      $or: [
        { senderId: userId, receiverId },
        { senderId: receiverId, receiverId: userId },
      ],
    }).sort({ createdAt: 1 });
  },
});
