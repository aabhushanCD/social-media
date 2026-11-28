import type { ClientSession } from "mongoose";
import type { SessionOptions } from "../../shared/types/mongo.js";

export const createCommentRepository = ({ CommentModel }) => {
  const applySession = (query: any, session?: ClientSession) => {
    if (session) {
      query.session(session);
    }
    return query;
  };

  return {
    async create(data, { session }: SessionOptions = {}) {
      if (!session) {
        return CommentModel.create(data);
      }

      const [comment] = await CommentModel.create([data], { session });
      return comment;
    },

    async findById(commentId, { session }: SessionOptions = {}) {
      return applySession(CommentModel.findById(commentId), session);
    },

    async findPopulatedById(commentId) {
      return CommentModel.findById(commentId).populate(
        "creatorId",
        "name imageUrl",
      );
    },

    async listByPost(postId) {
      return CommentModel.find({ postId })
        .sort({ createdAt: -1 })
        .populate("creatorId", "name imageUrl");
    },

    async updateText(commentId, text) {
      return CommentModel.findByIdAndUpdate(commentId, { text }, { new: true });
    },

    async deleteById(commentId, { session }: SessionOptions = {}) {
      return applySession(CommentModel.findByIdAndDelete(commentId), session);
    },

    async deleteManyByIds(commentIds, { session }: SessionOptions = {}) {
      if (!commentIds?.length) {
        return;
      }

      await applySession(
        CommentModel.deleteMany({ _id: { $in: commentIds } }),
        session,
      );
    },

    async setLike(commentId, userId, liked) {
      const update = liked
        ? { $addToSet: { likes: userId } }
        : { $pull: { likes: userId } };

      return CommentModel.findByIdAndUpdate(commentId, update, {
        new: true,
      }).select("likes");
    },
  };
};
