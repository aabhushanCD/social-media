import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import type { PaginationQuery } from "../../shared/types/common.js";
import type { MediaUploadResult } from "../../shared/types/media.js";
import {
  assertUploadedFiles,
  getUploadLimits,
  resolveMediaType,
  type MediaType,
  type UploadedFile,
} from "../../shared/media/upload-policy.js";
import {
  buildPostVisibilityFilter,
  isPostVisibility,
  isPostVisibleToViewer,
} from "./post.policy.js";
import type { PostServiceInput, PostUpdateInput } from "./post.types.js";

const resolveCreateVisibility = (visibility) => {
  if (visibility === undefined || visibility === null || visibility === "") {
    return "public";
  }

  if (!isPostVisibility(visibility)) {
    throw new ValidationError("Invalid post visibility");
  }

  return visibility;
};

export const createPostService = ({
  postRepository,
  commentRepository,
  mediaService,
  eventBus,
  friendService,
}) => {
  const assertPostOwner = (post, userId) => {
    if (String(post.creatorId) !== String(userId)) {
      throw new ForbiddenError("You are not authorized to modify this post");
    }
  };

  const assertCanViewPost = async (post, viewerId) => {
    if (!post) {
      throw new NotFoundError("Post not found");
    }

    const isFriend =
      post.visibility === "friends"
        ? await friendService.areFriends(viewerId, post.creatorId)
        : false;

    if (
      !isPostVisibleToViewer({
        visibility: post.visibility,
        creatorId: post.creatorId,
        viewerId,
        isFriend,
      })
    ) {
      throw new NotFoundError("Post not found");
    }

    return post;
  };

  const mapUploadedMedia = (
    uploads: Array<{ result: MediaUploadResult; type: MediaType }>,
  ) =>
    uploads.map(({ result, type }) => ({
      type,
      url: result.secure_url,
      publicId: result.public_id,
      thumbnail: type === "video" ? `${result.secure_url}.jpg` : null,
    }));

  return {
    async createPost({
      userId,
      content,
      visibility,
      files = [],
    }: PostServiceInput) {
      if (!content?.trim() && files.length === 0) {
        throw new ValidationError("Cannot create an empty post");
      }

      const uploadedFiles: UploadedFile[] = files ?? [];
      const uploads: Array<{ result: MediaUploadResult; type: MediaType }> = [];

      try {
        const safeVisibility = resolveCreateVisibility(visibility);

        if (uploadedFiles.length > 0) {
          assertUploadedFiles({
            files: uploadedFiles,
            allowedTypes: ["image", "video"],
            maxFiles: getUploadLimits().postFiles,
          });

          for (const file of uploadedFiles) {
            const type = resolveMediaType(file.mimetype, file.originalname);

            if (!file.path || !type) {
              throw new ValidationError("Uploaded file is missing or invalid");
            }

            uploads.push({
              result: await mediaService.upload(file.path, type),
              type,
            });
          }
        }

        return await postRepository.create({
          creatorId: userId,
          content,
          visibility: safeVisibility,
          media: mapUploadedMedia(uploads),
        });
      } catch (error) {
        if (uploads.length > 0) {
          await mediaService.deleteMany?.(
            uploads.map(({ result, type }) => ({
              type,
              url: result.secure_url,
              publicId: result.public_id,
            })),
          );
        }

        await mediaService.cleanupFiles?.(uploadedFiles);
        throw error;
      }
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
      const friendIds = await friendService.listFriendIds(userId);
      const visibilityFilter = buildPostVisibilityFilter({
        viewerId: userId,
        friendIds,
      });

      const [totalPosts, posts] = await Promise.all([
        postRepository.countVisible(visibilityFilter),
        postRepository.findFeed({
          skip,
          limit: safeLimit,
          filter: visibilityFilter,
        }),
      ]);

      return {
        posts,
        totalPosts,
        hasMore: skip + posts.length < totalPosts,
        userId,
      };
    },

    async getSearchedPost(searchPost: string | undefined, viewerId: string) {
      if (!searchPost?.trim()) {
        throw new ValidationError("Please enter a valid search");
      }

      const friendIds = await friendService.listFriendIds(viewerId);
      const visibilityFilter = buildPostVisibilityFilter({
        viewerId,
        friendIds,
      });

      const posts = await postRepository.search(
        searchPost.trim(),
        visibilityFilter,
      );
      return { posts, count: posts.length };
    },

    async getSinglePost(postId: string, viewerId: string) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findPopulatedById(postId);

      return assertCanViewPost(post, viewerId);
    },

    async getMyPosts(userId) {
      return postRepository.findByCreator(userId);
    },

    async getPostsByCreator(
      viewerId,
      creatorId,
      { isFriend }: { isFriend?: boolean } = {},
    ) {
      if (String(viewerId) === String(creatorId)) {
        return postRepository.findByCreatorLean(creatorId);
      }

      const friendIds =
        isFriend === true
          ? [creatorId]
          : isFriend === false
            ? []
            : await friendService.listFriendIds(viewerId);

      return postRepository.findByCreatorLean(
        creatorId,
        buildPostVisibilityFilter({ viewerId, friendIds }),
      );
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

    async updatePost({
      postId,
      userId,
      newContent,
      visibility,
    }: PostUpdateInput) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findById(postId);

      if (!post) {
        throw new NotFoundError("Post not found");
      }

      assertPostOwner(post, userId);

      const hasContent =
        typeof newContent === "string" && Boolean(newContent.trim());
      const hasVisibility = visibility !== undefined && visibility !== null;

      if (!hasContent && !hasVisibility) {
        throw new ValidationError("Nothing to update");
      }

      if (hasVisibility && !isPostVisibility(visibility)) {
        throw new ValidationError("Invalid post visibility");
      }

      if (hasContent) {
        post.content = newContent;
      }

      if (hasVisibility) {
        post.visibility = visibility;
      }

      await post.save();

      return (await postRepository.findPopulatedById(postId)) ?? post;
    },

    async toggleLike({ postId, userId }) {
      assertObjectId(postId, "post id");
      const post = await postRepository.findById(postId);

      await assertCanViewPost(post, userId);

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
      viewerId: string,
      { limit }: { limit?: string | number } = {},
    ) {
      assertObjectId(postId, "post id");

      const post = await postRepository.findById(postId);
      await assertCanViewPost(post, viewerId);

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

    assertCanViewPost,
  };
};
