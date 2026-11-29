export const createAuthRepository = ({ UserModel }) => ({
  async findByEmail(email) {
    return UserModel.findOne({ email });
  },

  async findById(userId) {
    return UserModel.findById(userId).select("-password").lean();
  },

  async findByIdWithPassword(userId) {
    return UserModel.findById(userId).select("_id password").lean();
  },

  async create({ name, email, password }) {
    return UserModel.create({ name, email, password });
  },

  async updatePassword(userId, password) {
    return UserModel.findByIdAndUpdate(userId, { $set: { password } });
  },
});
