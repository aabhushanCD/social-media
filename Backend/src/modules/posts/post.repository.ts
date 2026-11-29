import type { ClientSession } from "mongoose";
import type { SessionOptions } from "../../shared/types/mongo.js";

export const createPostRepository = ({ PostModel }) => {
  const applySession = (query: any, session?: ClientSession) => {
    if (session) {
      query.session(session);
    }
    return query;
  };

  return {
    async create(data, { session }: SessionOptions = {}) {
      if (!session) {
        return PostModel.create(data);
      }

      const [post] = await PostModel.create([data], { session });
      return post;
    },

    async countVisible(filter = {}) {
      return PostModel.countDocuments(filter);
    },

    async findFeed({ skip, limit, filter = {} }) {
      return PostModel.find(filter)
        .populate("creatorId", "imageUrl name")
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 });
    },

    async findById(postId, { session }: SessionOptions = {}) {
      return applySession(PostModel.findById(postId), session);
    },

    async findPopulatedById(postId) {
      return PostModel.findById(postId).populate("creatorId", "name imageUrl");
    },

    async findByCreator(creatorId) {
      return PostModel.find({ creatorId }).sort({ createdAt: -1 });
    },

    async findByCreatorLean(creatorId, filter = {}) {
      return PostModel.find({ creatorId, ...filter }).lean();
    },

    async deleteById(postId, { session }: SessionOptions = {}) {
      return applySession(PostModel.findByIdAndDelete(postId), session);
    },

    async addComment(postId, commentId, { session }: SessionOptions = {}) {
      return applySession(
        PostModel.findByIdAndUpdate(
          postId,
          { $push: { comments: commentId } },
          { new: true },
        ),
        session,
      );
    },

    async removeComment(postId, commentId, { session }: SessionOptions = {}) {
      return applySession(
        PostModel.findByIdAndUpdate(
          postId,
          { $pull: { comments: commentId } },
          { new: true },
        ),
        session,
      );
    },

    async setLike(postId, userId, liked) {
      const update = liked
        ? { $addToSet: { likes: userId } }
        : { $pull: { likes: userId } };

      return PostModel.findByIdAndUpdate(postId, update, { new: true }).select(
        "likes creatorId",
      );
    },

    async findLikes(postId, { limit = 50 } = {}) {
      const post = await PostModel.findById(postId).select("likes").lean();

      if (!post) {
        return null;
      }

      const total = post.likes?.length ?? 0;

      if (total === 0) {
        return { total, users: [] };
      }

      const slicedPost = await PostModel.findById(postId)
        .select({ likes: { $slice: -limit } })
        .populate("likes", "name imageUrl")
        .lean();

      const users = (slicedPost?.likes ?? []).filter(Boolean).reverse();

      return { total, users };
    },

    async search(text, filter = {}) {
      const hasFilter = Object.keys(filter).length > 0;

      return PostModel.find(
        hasFilter
          ? { $and: [filter, { $text: { $search: text } }] }
          : { $text: { $search: text } },
        { score: { $meta: "textScore" } },
      )
        .sort({ score: { $meta: "textScore" } })
        .populate("creatorId", "name imageUrl");
    },
  };
};
