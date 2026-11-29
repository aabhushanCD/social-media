import type { Server } from "socket.io";
import type { MediaUploadResult, StoredMedia } from "../types/media.js";

export const createRealtimeService = ({ io }: { io: Server }) => ({
  emitNewMessage(message: {
    receiverId: unknown;
    senderId: unknown;
    text?: string;
    [key: string]: unknown;
  }) {
    const receiverId = String(message.receiverId);
    const senderId = String(message.senderId);

    io.to(receiverId).emit("newMessage", message);
    io.to(senderId).emit("newMessage", message);
    io.to(receiverId).emit("newMessageNotify", message.text);
  },

  emitNotification(receiverId: unknown, notification: unknown) {
    io.to(String(receiverId)).emit("notification", notification);
  },

  emitMessageDeleted({
    messageId,
    scope,
    deletedBy,
    senderId,
    receiverId,
  }: {
    messageId: string;
    scope: "me" | "everyone";
    deletedBy: string;
    senderId: string;
    receiverId: string;
  }) {
    const payload = { messageId, scope, deletedBy, senderId, receiverId };

    if (scope === "me") {
      io.to(String(deletedBy)).emit("message:deleted", payload);
      return;
    }

    for (const userId of new Set([String(senderId), String(receiverId)])) {
      io.to(userId).emit("message:deleted", payload);
    }
  },

  emitToUser(userId: unknown, event: string, payload: unknown) {
    io.to(String(userId)).emit(event, payload);
  },

  emitToUsers(userIds: unknown[], event: string, payload: unknown) {
    for (const userId of new Set(userIds.filter(Boolean).map(String))) {
      io.to(userId).emit(event, payload);
    }
  },
});

export type MediaService = {
  upload(file: string): Promise<MediaUploadResult>;
  delete(media: StoredMedia): Promise<unknown>;
  deleteMany(media: StoredMedia[]): Promise<void>;
};

export type RealtimeService = ReturnType<typeof createRealtimeService>;
