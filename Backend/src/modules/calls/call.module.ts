import { createCallController } from "./call.controller.js";
import { createCallRegistry } from "./call.registry.js";
import { createCallRepository } from "./call.repository.js";
import { createCallRouter } from "./call.routes.js";
import { createCallService } from "./call.service.js";
import { registerCallHandlers } from "./call.socket.js";
import { Call } from "./call.model.js";

export const createCallModule = ({
  io,
  userService,
  friendService,
  realtime,
  verifyToken,
}) => {
  const callRepository = createCallRepository({ CallModel: Call });
  const callRegistry = createCallRegistry();
  const callService = createCallService({
    callRegistry,
    callRepository,
    userService,
    friendService,
    realtime,
  });
  const callController = createCallController({ callService });

  registerCallHandlers({ io, callService });

  return {
    router: createCallRouter({
      callController,
      verifyToken,
    }),
    service: callService,
    repository: callRepository,
    registry: callRegistry,
  };
};
