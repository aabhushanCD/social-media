import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createAuthRouter = ({ authController, verifyToken }) => {
  const router = Router();

  router.post("/login", asyncHandler(authController.login));
  router.post("/register", asyncHandler(authController.register));
  router.post("/logout", verifyToken, asyncHandler(authController.logout));
  router.get("/me", verifyToken, asyncHandler(authController.me));
  router.put(
    "/changePassword",
    verifyToken,
    asyncHandler(authController.changePassword),
  );
  router.post(
    "/sendPassResetMail",
    asyncHandler(authController.sendPassResetMail),
  );
  router.post("/reset/:id/:token", asyncHandler(authController.resetPassword));

  return router;
};
