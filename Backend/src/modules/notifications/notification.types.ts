export type NotificationType = "liked" | "shared" | "comment" | "newPost";

export interface CreateNotificationInput {
  type: NotificationType;
  senderId: string;
  receiverId: string;
  postId?: unknown;
  commentId?: unknown;
  message?: string;
}
