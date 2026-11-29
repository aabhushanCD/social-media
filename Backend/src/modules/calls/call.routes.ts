import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createCallRouter = ({ callController, verifyToken }) => {
  const router = Router();

  router.get("/ice", verifyToken, asyncHandler(callController.getIceServers));
  router.get("/history", verifyToken, asyncHandler(callController.getHistory));
  router.get(
    "/history/:peerId",
    verifyToken,
    asyncHandler(callController.getConversationHistory),
  );

  return router;
};
