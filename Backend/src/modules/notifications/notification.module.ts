import { createNotificationController } from "./notification.controller.js";
import { createNotificationRepository } from "./notification.repository.js";
import { createNotificationRouter } from "./notification.routes.js";
import { createNotificationService } from "./notification.service.js";
import { registerNotificationSubscribers } from "./notification.subscribers.js";
import { Notification } from "./notification.model.js";

export const createNotificationModule = ({
  realtime,
  eventBus,
  userService,
  verifyToken,
}) => {
  const notificationRepository = createNotificationRepository({
    NotificationModel: Notification,
  });
  const notificationService = createNotificationService({
    notificationRepository,
    realtime,
  });
  const notificationController = createNotificationController({
    notificationService,
  });
  const unsubscribe = registerNotificationSubscribers({
    eventBus,
    notificationService,
    userService,
  });

  return {
    router: createNotificationRouter({
      notificationController,
      verifyToken,
    }),
    service: notificationService,
    repository: notificationRepository,
    unsubscribe,
  };
};
