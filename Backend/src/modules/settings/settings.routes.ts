import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createSettingsRouter = ({ settingsController, verifyToken }) => {
  const router = Router();

  router.get("/", verifyToken, asyncHandler(settingsController.getSettings));
  router.patch(
    "/privacy",
    verifyToken,
    asyncHandler(settingsController.updatePrivacy),
  );
  router.patch(
    "/notifications",
    verifyToken,
    asyncHandler(settingsController.updateNotifications),
  );

  return router;
};
