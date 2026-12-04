import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";
import { uploadProfileImage } from "../../middleware/multer.js";

export const createProfileRouter = ({ profileController, verifyToken }) => {
  const router = Router();

  router.get(
    "/getUserProfile/:Id",
    verifyToken,
    asyncHandler(profileController.getUserProfile),
  );
  router.put(
    "/updateProfile",
    verifyToken,
    uploadProfileImage,
    asyncHandler(profileController.updateProfile),
  );

  return router;
};
