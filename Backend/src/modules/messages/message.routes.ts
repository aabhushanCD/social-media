import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";
import upload from "../../middleware/multer.js";

export const createMessageRouter = ({ messageController, verifyToken }) => {
  const router = Router();

  router.get(
    "/:receiverId",
    verifyToken,
    asyncHandler(messageController.getMessages),
  );
  router.post(
    "/sent/to/:receiverId",
    verifyToken,
    upload.single("media"),
    asyncHandler(messageController.sendMessage),
  );
  router.get(
    "/all/user",
    verifyToken,
    asyncHandler(messageController.getAllUsers),
  );

  return router;
};
