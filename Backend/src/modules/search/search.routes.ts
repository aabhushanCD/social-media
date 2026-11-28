import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createSearchRouter = ({ searchController, verifyToken }) => {
  const router = Router();

  router.post(
    "/users",
    verifyToken,
    asyncHandler(searchController.searchUsers),
  );
  router.post(
    "/posts",
    verifyToken,
    asyncHandler(searchController.searchPosts),
  );

  return router;
};
