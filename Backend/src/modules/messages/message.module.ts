import { createMessageController } from "./message.controller.js";
import { createMessageRepository } from "./message.repository.js";
import { createMessageRouter } from "./message.routes.js";
import { createMessageService } from "./message.service.js";
import { Messenger } from "./message.model.js";

export const createMessageModule = ({
  userService,
  friendService,
  mediaService,
  realtime,
  verifyToken,
}) => {
  const messageRepository = createMessageRepository({
    MessengerModel: Messenger,
  });
  const messageService = createMessageService({
    messageRepository,
    userService,
    friendService,
    mediaService,
    realtime,
  });
  const messageController = createMessageController({
    messageService,
    userService,
  });

  return {
    router: createMessageRouter({ messageController, verifyToken }),
    service: messageService,
    repository: messageRepository,
  };
};
