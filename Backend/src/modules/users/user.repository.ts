import type { ClientSession } from "mongoose";
import type { SessionOptions } from "../../shared/types/mongo.js";

const PROFILE_FIELDS =
  "name imageUrl bio preferences.privacy.profileVisibility highlight.post highlight.meidaIndex highlight.memo highlight.type";
const AUTH_USER_FIELDS =
  "name email phoneNumber imageUrl imagePublicId address preferences bio emailVerifiedAt";

export const createUserRepository = ({ UserModel }) => {
  const applySession = (query: any, session?: ClientSession) => {
    if (session) {
      query.session(session);
    }
    return query;
  };

  return {
    async findByEmail(email) {
      return UserModel.findOne({ email });
    },

    async findById(userId, { session }: SessionOptions = {}) {
      const query = UserModel.findById(userId)
        .select("_id name email imageUrl")
        .lean();
      return applySession(query, session);
    },

    async findAuthUser(userId) {
      return UserModel.findById(userId).select(AUTH_USER_FIELDS).lean();
    },

    async findAuthVersion(userId) {
      return UserModel.findById(userId).select("_id tokenVersion").lean();
    },

    async findAvatarById(userId) {
      return UserModel.findById(userId).select("imageUrl imagePublicId").lean();
    },

    async findProfileById(userId) {
      return UserModel.findById(userId)
        .select(PROFILE_FIELDS)
        .populate({
          path: "highlight.post",
          select: "media content visibility",
        })
        .lean();
    },

    async listOtherUsers(userId, { session }: SessionOptions = {}) {
      const query = UserModel.find({ _id: { $ne: userId } })
        .select("-password")
        .lean();
      return applySession(query, session);
    },

    async listUsersExcluding(
      userId,
      excludedIds = [],
      { session }: SessionOptions = {},
    ) {
      const query = UserModel.find({
        _id: {
          $ne: userId,
          ...(excludedIds.length ? { $nin: excludedIds } : {}),
        },
      })
        .select("name email imageUrl")
        .lean();
      return applySession(query, session);
    },

    async searchByName(text, excludeId) {
      return UserModel.find({
        _id: { $ne: excludeId },
        name: { $regex: text, $options: "i" },
      }).select("name imageUrl");
    },

    async create({ name, email, password }) {
      return UserModel.create({ name, email, password });
    },

    async findPreferencesById(userId) {
      return UserModel.findById(userId).select("preferences").lean();
    },

    async updatePreferences(userId, preferences) {
      return UserModel.findByIdAndUpdate(
        userId,
        { $set: { preferences } },
        { new: true },
      )
        .select("-password")
        .lean();
    },

    async updateProfile(userId, updates) {
      if (Object.keys(updates).length === 0) {
        return UserModel.findById(userId).select("-password").lean();
      }

      return UserModel.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true },
      )
        .select("-password")
        .lean();
    },

    async updatePassword(userId, password) {
      return UserModel.findByIdAndUpdate(userId, { $set: { password } });
    },

    async addHighlight(userId, highlight) {
      return UserModel.findByIdAndUpdate(
        userId,
        { $push: { highlight } },
        { new: true },
      );
    },

    async removeHighlight(userId, highlightId) {
      return UserModel.findOneAndUpdate(
        { _id: userId, "highlight._id": highlightId },
        { $pull: { highlight: { _id: highlightId } } },
        { new: true },
      )
        .select("highlight")
        .lean();
    },

    async findHighlights(userId) {
      return UserModel.findById(userId)
        .select("highlight")
        .populate("highlight.post")
        .lean();
    },
  };
};
