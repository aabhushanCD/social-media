import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createNotificationRouter = ({
  notificationController,
  verifyToken,
}) => {
  const router = Router();

  router.get(
    "/",
    verifyToken,
    asyncHandler(notificationController.getNotifications),
  );
  router.patch(
    "/read-all",
    verifyToken,
    asyncHandler(notificationController.markAllAsRead),
  );
  router.patch(
    "/read/:id",
    verifyToken,
    asyncHandler(notificationController.markAsRead),
  );
  router.delete(
    "/:id",
    verifyToken,
    asyncHandler(notificationController.deleteNotification),
  );
  router.delete(
    "/",
    verifyToken,
    asyncHandler(notificationController.clearAllNotifications),
  );

  return router;
};
