export const createAuthRepository = ({ UserModel }) => ({
  async findByEmail(email) {
    return UserModel.findOne({ email });
  },

  async findById(userId) {
    return UserModel.findById(userId).select("-password").lean();
  },

  async findByIdWithPassword(userId) {
    return UserModel.findById(userId)
      .select("_id password tokenVersion emailVerifiedAt")
      .lean();
  },

  async create({ name, email, password }) {
    return UserModel.create({ name, email, password });
  },

  async updatePassword(userId, password) {
    return UserModel.findByIdAndUpdate(
      userId,
      {
        $set: { password },
        $inc: { tokenVersion: 1 },
      },
      { new: true },
    );
  },

  async markEmailVerified(userId) {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { emailVerifiedAt: new Date() } },
      { new: true },
    );
  },

  async setPendingEmail(userId, pendingEmail) {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { pendingEmail } },
      { new: true },
    );
  },

  async clearPendingEmail(userId) {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { pendingEmail: null } },
      { new: true },
    );
  },

  async updateEmail(userId, email) {
    return UserModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          email,
          emailVerifiedAt: new Date(),
          pendingEmail: null,
        },
        $inc: { tokenVersion: 1 },
      },
      { new: true },
    );
  },
});
