import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createFriendRouter = ({ friendController, verifyToken }) => {
  const router = Router();

  router.get(
    "/getAllFriends",
    verifyToken,
    asyncHandler(friendController.getAllFriends),
  );
  router.get(
    "/getAllRequest",
    verifyToken,
    asyncHandler(friendController.getAllRequests),
  );
  router.post(
    "/sendRequest/:toId",
    verifyToken,
    asyncHandler(friendController.sendRequest),
  );
  router.post(
    "/acceptRequest/:friendId",
    verifyToken,
    asyncHandler(friendController.acceptRequest),
  );
  router.get(
    "/getAllUsers",
    verifyToken,
    asyncHandler(friendController.getAllUsers),
  );

  return router;
};
