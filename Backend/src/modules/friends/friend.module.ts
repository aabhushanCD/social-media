import { createFriendController } from "./friend.controller.js";
import { createFriendRepository } from "./friend.repository.js";
import { createFriendRouter } from "./friend.routes.js";
import { createFriendService } from "./friend.service.js";
import Friend from "./friend.model.js";

export const createFriendModule = ({ userService, verifyToken }) => {
  const friendRepository = createFriendRepository({ FriendModel: Friend });
  const friendService = createFriendService({
    friendRepository,
    userService,
  });
  const friendController = createFriendController({
    friendService,
  });

  return {
    router: createFriendRouter({
      friendController,
      verifyToken,
    }),
    service: friendService,
    repository: friendRepository,
  };
};
