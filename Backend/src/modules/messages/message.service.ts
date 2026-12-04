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
import type { DeleteMessageInput, SendMessageInput } from "./message.types.js";

const DELETE_SCOPES = ["me", "everyone"];

export const createMessageService = ({
  messageRepository,
  userService,
  friendService,
  mediaService,
  realtime,
}) => ({
  async send({ userId, receiverId, text, file }: SendMessageInput) {
    assertObjectId(receiverId, "receiver id");

    if (!text?.trim() && !file) {
      throw new ValidationError("Could not send an empty message");
    }

    const receiver = await userService.getById(receiverId);

    if (!receiver) {
      throw new NotFoundError("User is not available");
    }

    const receiverPreferences = await userService.getPreferences(receiverId);

    if (receiverPreferences.privacy.messagePrivacy === "friends") {
      const areFriends = await friendService.areFriends(userId, receiverId);

      if (!areFriends) {
        throw new ForbiddenError(
          "This user only accepts messages from friends",
        );
      }
    }

    let media = null;
    let mediaPublicId = null;
    let mediaType: MediaType | null = null;

    try {
      if (file) {
        assertUploadedFiles({
          files: [file],
          allowedTypes: ["image", "video"],
          maxFiles: 1,
        });

        const type = resolveMediaType(file.mimetype, file.originalname);

        if (!file.path || !type) {
          throw new ValidationError("Uploaded file is missing or invalid");
        }

        const uploaded = await mediaService.upload(file.path, type);
        media = uploaded?.secure_url ?? null;
        mediaPublicId = uploaded?.public_id ?? null;
        mediaType = type;
      }

      const newMessage = await messageRepository.create({
        senderId: userId,
        receiverId,
        text,
        media,
        mediaPublicId,
        mediaType,
      });

      realtime.emitNewMessage(newMessage);

      return newMessage;
    } catch (error) {
      if (mediaPublicId) {
        await mediaService.delete?.({
          publicId: mediaPublicId,
          type: mediaType ?? "image",
          url: media,
        });
      }

      if (file) {
        await mediaService.cleanupFiles?.([file]);
      }

      throw error;
    }
  },

  async getConversation({ userId, receiverId }) {
    assertObjectId(receiverId, "receiver id");
    return messageRepository.findConversation(userId, receiverId);
  },

  async getConversationPreviews(userId) {
    const rows = await messageRepository.findLatestForUser(userId);

    return rows.map((row) => ({
      peerId: String(row._id),
      lastMessage: {
        _id: row.lastMessage?._id,
        senderId: row.lastMessage?.senderId,
        receiverId: row.lastMessage?.receiverId,
        text: row.lastMessage?.text ?? "",
        media: row.lastMessage?.media ?? null,
        createdAt: row.lastMessage?.createdAt,
      },
    }));
  },

  async deleteMessage({ userId, messageId, scope }: DeleteMessageInput) {
    assertObjectId(messageId, "message id");

    if (!DELETE_SCOPES.includes(scope)) {
      throw new ValidationError("Delete scope must be me or everyone");
    }

    const message = await messageRepository.findById(messageId);

    if (!message) {
      throw new NotFoundError("Message not found");
    }

    const isSender = String(message.senderId) === String(userId);
    const isReceiver = String(message.receiverId) === String(userId);

    if (!isSender && !isReceiver) {
      throw new NotFoundError("Message not found");
    }

    if (scope === "everyone" && !isSender) {
      throw new ForbiddenError(
        "Only the sender can delete this message for everyone",
      );
    }

    if (scope === "me") {
      await messageRepository.deleteForUser(messageId, userId);
    } else {
      await messageRepository.deleteForEveryone(messageId, userId);

      if (message.mediaPublicId) {
        await mediaService.delete?.({
          publicId: message.mediaPublicId,
          type: message.mediaType ?? "image",
          url: message.media,
        });
      }
    }

    realtime.emitMessageDeleted({
      messageId: String(message._id),
      scope,
      deletedBy: String(userId),
      senderId: String(message.senderId),
      receiverId: String(message.receiverId),
    });

    return {
      messageId: String(message._id),
      scope,
    };
  },
});
