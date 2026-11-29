import { UnauthorizedError } from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";

export const createPostController = ({ postService, commentService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async createPost(req, res) {
      const post = await postService.createPost({
        userId: getUserId(req),
        content: req.body.content,
        visibility: req.body.visibility,
        files: req.files ?? [],
      });

      return res.status(200).json({
        message: "Successfully Posted!",
        newPost: post,
      });
    },

    async getFeed(req, res) {
      const result = await postService.getFeed({
        page: req.query.page,
        limit: req.query.limit,
        userId: getUserId(req),
      });

      return res.status(200).json({
        success: true,
        message: "Successfully fetched posts",
        ...result,
      });
    },

    async getSearchedPost(req, res) {
      const result = await postService.getSearchedPost(
        req.body.searchPost,
        getUserId(req),
      );

      return res.status(200).json({
        success: true,
        ...result,
      });
    },

    async deletePost(req, res) {
      await postService.deletePost({
        postId: req.params.postId,
        userId: getUserId(req),
      });

      return res.status(200).json({
        success: true,
        message: "Post Deleted Successfully",
      });
    },

    async updatePost(req, res) {
      const postId = req.params.postId ?? req.body.postId;
      assertObjectId(postId, "post id");

      const post = await postService.updatePost({
        postId,
        userId: getUserId(req),
        newContent: req.body.newContent,
        visibility: req.body.visibility,
      });

      return res.status(200).json({
        success: true,
        message: "successfully update post",
        post,
      });
    },

    async getSinglePost(req, res) {
      const post = await postService.getSinglePost(
        req.params.postId,
        getUserId(req),
      );
      return res.status(200).json({ post });
    },

    async getMyPosts(req, res) {
      const posts = await postService.getMyPosts(getUserId(req));
      return res.status(200).json({ success: true, posts });
    },

    async likePost(req, res) {
      const result = await postService.toggleLike({
        postId: req.params.postId,
        userId: getUserId(req),
      });

      return res.status(200).json({
        success: true,
        message: result.liked ? "Post Liked" : "Post unLiked",
        likes: result.likes,
      });
    },

    async getPostLikes(req, res) {
      const result = await postService.getLikes(
        req.params.postId,
        getUserId(req),
        { limit: req.query.limit },
      );

      return res.status(200).json({
        success: true,
        ...result,
      });
    },

    async sendComment(req, res) {
      const newComment = await commentService.create({
        postId: req.params.postId,
        userId: getUserId(req),
        text: req.body.commentText,
        file: req.file,
      });

      return res.status(200).json({
        message: "Successfully commented",
        success: true,
        newComment,
      });
    },

    async getAllComments(req, res) {
      const comments = await commentService.list(
        req.params.postId,
        getUserId(req),
      );

      return res.status(200).json({
        success: true,
        message: "Comments fetched successfully",
        comments,
      });
    },

    async deleteComment(req, res) {
      await commentService.delete({
        postId: req.params.postId,
        commentId: req.params.commentId,
        userId: getUserId(req),
      });

      return res.status(200).json({
        success: true,
        message: "Successfully Deleted Comment",
      });
    },

    async editComment(req, res) {
      const comment = await commentService.edit({
        commentId: req.params.commentId,
        userId: getUserId(req),
        text: req.body.commentText,
      });

      return res.status(200).json({
        success: true,
        message: "Comment updated successfully",
        comment,
      });
    },

    async likeComment(req, res) {
      const result = await commentService.toggleLike({
        commentId: req.params.commentId,
        userId: getUserId(req),
      });

      return res.status(200).json({
        success: true,
        message: result.liked ? "Like added" : "Liked removed",
        totalLike: result.likes,
      });
    },
  };
};
