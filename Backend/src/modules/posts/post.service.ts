import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import type { PaginationQuery } from "../../shared/types/common.js";
import type { PostServiceInput } from "./post.types.js";

export const createPostService = ({
  postRepository,
  commentRepository,
  mediaService,
  eventBus,
}) => {
  const assertPostOwner = (post, userId) => {
    if (String(post.creatorId) !== String(userId)) {
      throw new ForbiddenError("You are not authorized to modify this post");
    }
  };

  const mapUploadedMedia = (uploads) =>
    uploads.map((result) => ({
      type: result.resource_type,
      url: result.secure_url,
      publicId: result.public_id,
      thumbnail:
        result.resource_type === "video" ? `${result.secure_url}.jpg` : null,
    }));

  return {
    async createPost({ userId, content, files = [] }: PostServiceInput) {
      if (!content?.trim() && files.length === 0) {
        throw new ValidationError("Cannot create an empty post");
      }

      const uploads =
        files.length > 0
          ? await Promise.all(
              files.map((file) => mediaService.upload(file.path)),
            )
          : [];

      const post = await postRepository.create({
        creatorId: userId,
        content,
        media: mapUploadedMedia(uploads),
      });

      return post;
    },

    async getFeed({
      page = 1,
      limit = 3,
      userId,
    }: PaginationQuery & { userId: string }) {
      const parsedPage = Number.parseInt(String(page), 10);
      const parsedLimit = Number.parseInt(String(limit), 10);
      const safePage =
        Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
      const safeLimit =
        Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.min(parsedLimit, 50)
          : 3;

      const skip = (safePage - 1) * safeLimit;
      const [totalPosts, posts] = await Promise.all([
        postRepository.countAll(),
        postRepository.findFeed({ skip, limit: safeLimit }),
      ]);

      return {
        posts,
        totalPosts,
        hasMore: skip + posts.length < totalPosts,
        userId,
      };
    },

    async getSearchedPost(searchPost?: string) {
      if (!searchPost?.trim()) {
        throw new ValidationError("Please enter a valid search");
      }

      const posts = await postRepository.search(searchPost.trim());
      return { posts, count: posts.length };
    },

    async getSinglePost(postId) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findPopulatedById(postId);

      if (!post) {
        throw new NotFoundError("Post not found");
      }

      return post;
    },

    async getMyPosts(userId) {
      return postRepository.findByCreator(userId);
    },

    async getPostsByCreator(userId) {
      return postRepository.findByCreatorLean(userId);
    },

    async deletePost({ postId, userId }) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findById(postId);

      if (!post) {
        throw new NotFoundError("Post not found");
      }

      assertPostOwner(post, userId);

      await mediaService.deleteMany(post.media);
      await commentRepository.deleteManyByIds(post.comments);
      await postRepository.deleteById(postId);

      eventBus.emit("post.deleted", { postId, userId });

      return { postId };
    },

    async updatePost({ postId, userId, newContent }) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findById(postId);

      if (!post) {
        throw new NotFoundError("Post not found");
      }

      assertPostOwner(post, userId);

      if (typeof newContent === "string" && newContent.trim()) {
        post.content = newContent;
        await post.save();
      }

      return post;
    },

    async toggleLike({ postId, userId }) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findById(postId);

      if (!post) {
        throw new NotFoundError("Post not found");
      }

      const liked = post.likes.some((id) => String(id) === String(userId));
      const updatedPost = await postRepository.setLike(postId, userId, !liked);

      if (!liked && String(post.creatorId) !== String(userId)) {
        eventBus.emit("post.liked", {
          actorId: userId,
          post,
        });
      }

      return {
        likes: updatedPost?.likes ?? [],
        liked: !liked,
      };
    },

    async getLikes(
      postId: string,
      { limit }: { limit?: string | number } = {},
    ) {
      assertObjectId(postId, "post id");

      const parsedLimit = Number.parseInt(String(limit), 10);
      const safeLimit =
        Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.min(parsedLimit, 100)
          : 50;

      const result = await postRepository.findLikes(postId, {
        limit: safeLimit,
      });

      if (!result) {
        throw new NotFoundError("Post not found");
      }

      const users = result.users.map((user) => ({
        _id: user._id,
        name: user.name || "User",
        imageUrl: user.imageUrl || "",
      }));

      return {
        total: result.total,
        returned: users.length,
        hasMore: result.total > users.length,
        users,
      };
    },
  };
};
