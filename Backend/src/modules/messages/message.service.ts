import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import type { SendMessageInput } from "./message.types.js";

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

    if (file) {
      const uploaded = await mediaService.upload(file.path);
      media = uploaded?.secure_url ?? null;
    }

    const newMessage = await messageRepository.create({
      senderId: userId,
      receiverId,
      text,
      media,
    });

    realtime.emitNewMessage(newMessage);

    return newMessage;
  },

  async getConversation({ userId, receiverId }) {
    assertObjectId(receiverId, "receiver id");
    return messageRepository.findConversation(userId, receiverId);
  },
});
