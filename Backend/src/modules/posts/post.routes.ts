import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";
import {
  uploadCommentImage,
  uploadPostMedia,
} from "../../middleware/multer.js";

export const createPostRouter = ({ postController, verifyToken }) => {
  const router = Router();

  router.post(
    "/createPost",
    verifyToken,
    uploadPostMedia,
    asyncHandler(postController.createPost),
  );
  router.get(
    "/getPostPagenation",
    verifyToken,
    asyncHandler(postController.getFeed),
  );
  router.get(
    "/getSearchedPost",
    verifyToken,
    asyncHandler(postController.getSearchedPost),
  );
  router.delete(
    "/deletePost/:postId",
    verifyToken,
    asyncHandler(postController.deletePost),
  );
  router.put(
    "/updatePost",
    verifyToken,
    asyncHandler(postController.updatePost),
  );
  router.put(
    "/updatePost/:postId",
    verifyToken,
    asyncHandler(postController.updatePost),
  );
  router.get(
    "/getSinglePost/:postId",
    verifyToken,
    asyncHandler(postController.getSinglePost),
  );
  router.get("/myPost", verifyToken, asyncHandler(postController.getMyPosts));

  router.put(
    "/like_dislikePost/:postId",
    verifyToken,
    asyncHandler(postController.likePost),
  );
  router.get(
    "/getPostLikes/:postId",
    verifyToken,
    asyncHandler(postController.getPostLikes),
  );
  router.post(
    "/sendComment/:postId",
    verifyToken,
    uploadCommentImage,
    asyncHandler(postController.sendComment),
  );
  router.get(
    "/getAllComments/:postId",
    verifyToken,
    asyncHandler(postController.getAllComments),
  );
  router.delete(
    "/deleteComment/:postId/comment/:commentId",
    verifyToken,
    asyncHandler(postController.deleteComment),
  );
  router.put(
    "/editComment/:commentId",
    verifyToken,
    asyncHandler(postController.editComment),
  );
  router.put(
    "/likeComment/:commentId",
    verifyToken,
    asyncHandler(postController.likeComment),
  );

  return router;
};
