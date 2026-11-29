import { NotFoundError } from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import type { CreateNotificationInput } from "./notification.types.js";

export const createNotificationService = ({
  notificationRepository,
  realtime,
}) => ({
  async list(receiverId) {
    return notificationRepository.list(receiverId);
  },

  async markRead({ notificationId, receiverId }) {
    assertObjectId(notificationId, "notification id");
    const notification = await notificationRepository.markRead(
      notificationId,
      receiverId,
    );

    if (!notification) {
      throw new NotFoundError("Notification not found");
    }

    return notification;
  },

  async markAllRead(receiverId) {
    const result = await notificationRepository.markAllRead(receiverId);
    return { modifiedCount: result.modifiedCount ?? 0 };
  },

  async delete({ notificationId, receiverId }) {
    assertObjectId(notificationId, "notification id");
    const notification = await notificationRepository.deleteOne(
      notificationId,
      receiverId,
    );

    if (!notification) {
      throw new NotFoundError("Notification not found");
    }

    return notification;
  },

  async clearAll(receiverId) {
    await notificationRepository.clearAll(receiverId);
  },

  async notify({
    type,
    senderId,
    receiverId,
    postId = null,
    commentId = null,
    message,
  }: CreateNotificationInput) {
    const notification = await notificationRepository.create({
      type,
      senderId,
      receiverId,
      postId,
      commentId,
      message,
    });

    const populated = await notificationRepository.findPopulatedById(
      notification._id,
    );

    realtime.emitNotification(receiverId, populated ?? notification);
    return populated ?? notification;
  },

  async deleteForPost(postId) {
    await notificationRepository.deleteByPost(postId);
  },
});
