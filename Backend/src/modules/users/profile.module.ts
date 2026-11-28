import { createHighlightController } from "./highlight.controller.js";
import { createHighlightRouter } from "./highlight.routes.js";
import { createHighlightService } from "./highlight.service.js";
import { createProfileController } from "./profile.controller.js";
import { createProfileRouter } from "./profile.routes.js";
import { createProfileService } from "./profile.service.js";

export const createProfileModule = ({
  userRepository,
  postService,
  friendService,
  mediaService,
  verifyToken,
}) => {
  const profileService = createProfileService({
    userRepository,
    postService,
    friendService,
    mediaService,
  });
  const highlightService = createHighlightService({
    userRepository,
    postService,
  });
  const profileController = createProfileController({ profileService });
  const highlightController = createHighlightController({
    highlightService,
  });

  return {
    profileRouter: createProfileRouter({
      profileController,
      verifyToken,
    }),
    highlightRouter: createHighlightRouter({
      highlightController,
      verifyToken,
    }),
    profileService,
    highlightService,
  };
};
