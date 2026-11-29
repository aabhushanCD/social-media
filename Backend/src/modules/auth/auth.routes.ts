import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";
import { createRateLimiter } from "../../shared/http/rate-limit.js";

export const createAuthRouter = ({ authController, verifyToken }) => {
  const router = Router();
  const authAttemptLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 20,
    message: "Too many authentication attempts. Please try again later.",
  });
  const emailLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 8,
    message: "Too many email requests. Please try again later.",
  });

  router.post("/login", authAttemptLimiter, asyncHandler(authController.login));
  router.post(
    "/register",
    authAttemptLimiter,
    asyncHandler(authController.register),
  );
  router.post("/logout", verifyToken, asyncHandler(authController.logout));
  router.get("/me", verifyToken, asyncHandler(authController.me));
  router.put(
    "/changePassword",
    verifyToken,
    asyncHandler(authController.changePassword),
  );
  router.post(
    "/sendPassResetMail",
    emailLimiter,
    asyncHandler(authController.sendPassResetMail),
  );
  router.post(
    "/reset-password/:token",
    authAttemptLimiter,
    asyncHandler(authController.resetPassword),
  );
  router.post(
    "/reset/:id/:token",
    asyncHandler(authController.legacyResetPassword),
  );
  router.post(
    "/verify-email",
    authAttemptLimiter,
    asyncHandler(authController.verifyEmail),
  );
  router.post(
    "/resend-verification",
    emailLimiter,
    asyncHandler(authController.resendVerification),
  );
  router.post(
    "/request-email-change",
    verifyToken,
    emailLimiter,
    asyncHandler(authController.requestEmailChange),
  );
  router.post(
    "/confirm-email-change",
    authAttemptLimiter,
    asyncHandler(authController.confirmEmailChange),
  );

  return router;
};
