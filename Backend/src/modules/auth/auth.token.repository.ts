export const createAuthTokenRepository = ({ AuthTokenModel }) => ({
  async create(data) {
    return AuthTokenModel.create(data);
  },

  async invalidateActive(userId, type) {
    return AuthTokenModel.updateMany(
      { userId, type, usedAt: null },
      { $set: { usedAt: new Date() } },
    );
  },

  async findActive(tokenHash, type) {
    return AuthTokenModel.findOne({
      tokenHash,
      type,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
  },

  async consume(tokenId) {
    return AuthTokenModel.findOneAndUpdate(
      { _id: tokenId, usedAt: null },
      { $set: { usedAt: new Date() } },
      { new: true },
    );
  },
});
