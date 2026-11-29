import type {
  CommentCreatedEvent,
  PostDeletedEvent,
  PostLikedEvent,
} from "../../shared/types/events.js";

export const registerNotificationSubscribers = ({
  eventBus,
  notificationService,
  userService,
}) => {
  const isEnabled = async (receiverId, key) => {
    try {
      const preferences = await userService.getPreferences(receiverId);
      return preferences.notifications[key] !== false;
    } catch {
      // Notification preference lookup must never break the post action.
      return true;
    }
  };

  const onPostLiked = async ({ actorId, post }: PostLikedEvent) => {
    if (String(post.creatorId) === String(actorId)) {
      return;
    }

    if (!(await isEnabled(post.creatorId, "likes"))) {
      return;
    }

    try {
      await notificationService.notify({
        type: "liked",
        senderId: actorId,
        receiverId: post.creatorId,
        postId: post._id,
        message: "Liked your post ❤️",
      });
    } catch (error) {
      console.error("Failed to create like notification:", error);
    }
  };

  const onCommentCreated = async ({
    actorId,
    post,
    commentId,
  }: CommentCreatedEvent) => {
    if (String(post.creatorId) === String(actorId)) {
      return;
    }

    if (!(await isEnabled(post.creatorId, "comments"))) {
      return;
    }

    try {
      await notificationService.notify({
        type: "comment",
        senderId: actorId,
        receiverId: post.creatorId,
        postId: post._id,
        commentId,
        message: "Comments on your post",
      });
    } catch (error) {
      console.error("Failed to create comment notification:", error);
    }
  };

  const onPostDeleted = ({ postId }: PostDeletedEvent) => {
    notificationService.deleteForPost(postId).catch((error) => {
      console.error("Failed to clean post notifications:", error);
    });
  };

  eventBus.on("post.liked", onPostLiked);
  eventBus.on("comment.created", onCommentCreated);
  eventBus.on("post.deleted", onPostDeleted);

  return () => {
    eventBus.off("post.liked", onPostLiked);
    eventBus.off("comment.created", onCommentCreated);
    eventBus.off("post.deleted", onPostDeleted);
  };
};
