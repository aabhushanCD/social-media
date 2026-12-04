import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import {
  assertUploadedFiles,
  resolveMediaType,
  type MediaType,
} from "../../shared/media/upload-policy.js";
import type { CommentServiceInput } from "./post.types.js";

export const createCommentService = ({
  commentRepository,
  postRepository,
  mediaService,
  eventBus,
  postService,
}) => {
  const assertVisiblePost = async (postId, userId) => {
    const post = await postRepository.findById(postId);
    return postService.assertCanViewPost(post, userId);
  };

  return {
    async create({ postId, userId, text, file }: CommentServiceInput) {
      assertObjectId(postId, "post id");

      if (!text?.trim() && !file) {
        throw new ValidationError("Comment text or image is required");
      }

      const post = await assertVisiblePost(postId, userId);

      let imageUrl = null;
      let imagePublicId = null;
      let imageType: MediaType | null = null;

      try {
        if (file) {
          assertUploadedFiles({
            files: [file],
            allowedTypes: ["image"],
            maxFiles: 1,
          });

          const type = resolveMediaType(file.mimetype, file.originalname);

          if (!file.path || !type) {
            throw new ValidationError("Uploaded file is missing or invalid");
          }

          const uploaded = await mediaService.upload(file.path, type);
          imageUrl = uploaded?.secure_url ?? null;
          imagePublicId = uploaded?.public_id ?? null;
          imageType = type;
        }

        const comment = await commentRepository.create({
          creatorId: userId,
          postId,
          text,
          imageUrl,
          imagePublicId,
          imageType,
        });

        await postRepository.addComment(postId, comment._id);

        const savedComment = await commentRepository.findPopulatedById(
          comment._id,
        );

        if (String(post.creatorId) !== String(userId)) {
          eventBus.emit("comment.created", {
            actorId: userId,
            post,
            commentId: comment._id,
          });
        }

        return savedComment ?? comment;
      } catch (error) {
        if (imagePublicId) {
          await mediaService.delete?.({
            publicId: imagePublicId,
            type: imageType ?? "image",
            url: imageUrl,
          });
        }

        if (file) {
          await mediaService.cleanupFiles?.([file]);
        }

        throw error;
      }
    },

    async list(postId, userId) {
      assertObjectId(postId, "post id");
      await assertVisiblePost(postId, userId);

      return commentRepository.listByPost(postId);
    },

    async delete({ postId, commentId, userId }) {
      assertObjectId(postId, "post id");
      assertObjectId(commentId, "comment id");

      const post = await assertVisiblePost(postId, userId);

      const comment = await commentRepository.findById(commentId);

      if (!comment || String(comment.postId) !== String(postId)) {
        throw new NotFoundError("Comment not found");
      }

      const isCommentOwner = String(comment.creatorId) === String(userId);
      const isPostOwner = String(post.creatorId) === String(userId);

      if (!isCommentOwner && !isPostOwner) {
        throw new ForbiddenError("Unauthorized");
      }

      if (comment.imagePublicId) {
        await mediaService.delete?.({
          publicId: comment.imagePublicId,
          type: comment.imageType ?? "image",
          url: comment.imageUrl,
        });
      }

      await commentRepository.deleteById(commentId);
      await postRepository.removeComment(postId, commentId);

      return { commentId };
    },

    async edit({ commentId, userId, text }) {
      assertObjectId(commentId, "comment id");

      if (!text?.trim()) {
        throw new ValidationError("Comment cannot be empty");
      }

      const comment = await commentRepository.findById(commentId);

      if (!comment) {
        throw new NotFoundError("Comment does not exist");
      }

      await assertVisiblePost(comment.postId, userId);

      if (String(comment.creatorId) !== String(userId)) {
        throw new ForbiddenError("Unauthorized");
      }

      return commentRepository.updateText(commentId, text);
    },

    async toggleLike({ commentId, userId }) {
      assertObjectId(commentId, "comment id");
      const comment = await commentRepository.findById(commentId);

      if (!comment) {
        throw new NotFoundError("Comment does not exist");
      }

      await assertVisiblePost(comment.postId, userId);

      const liked = comment.likes.some((id) => String(id) === String(userId));
      const updated = await commentRepository.setLike(
        commentId,
        userId,
        !liked,
      );

      return {
        likes: updated?.likes ?? [],
        liked: !liked,
      };
    },
  };
};
