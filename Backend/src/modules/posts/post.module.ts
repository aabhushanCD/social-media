import { createCommentRepository } from "./comment.repository.js";
import { createCommentService } from "./comment.service.js";
import { createPostController } from "./post.controller.js";
import { createPostRepository } from "./post.repository.js";
import { createPostRouter } from "./post.routes.js";
import { createPostService } from "./post.service.js";
import Comment from "./comment.model.js";
import Post from "./post.model.js";

export const createPostModule = ({ mediaService, eventBus, verifyToken }) => {
  const postRepository = createPostRepository({ PostModel: Post });
  const commentRepository = createCommentRepository({ CommentModel: Comment });
  const postService = createPostService({
    postRepository,
    commentRepository,
    mediaService,
    eventBus,
  });
  const commentService = createCommentService({
    commentRepository,
    postRepository,
    mediaService,
    eventBus,
  });
  const postController = createPostController({
    postService,
    commentService,
  });

  return {
    router: createPostRouter({ postController, verifyToken }),
    postService,
    commentService,
    postRepository,
    commentRepository,
  };
};
