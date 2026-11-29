import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { getJwtSecret } from "../../config/env.js";
import { mapAuthUser } from "../users/user.mapper.js";
import {
  buildAuthLink,
  createRawToken,
  hashToken,
  tokenExpiry,
} from "./auth.tokens.js";
import type {
  ChangePasswordInput,
  ConfirmEmailChangeInput,
  LoginInput,
  RegisterInput,
  RequestEmailChangeInput,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from "./auth.types.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_REGISTER_MESSAGE =
  "Account created. Check your inbox to verify your email.";
const GENERIC_RESET_MESSAGE =
  "If an account exists for that email, a reset link has been sent.";
const GENERIC_VERIFICATION_MESSAGE =
  "If an account needs verification, a verification link has been sent.";
const GENERIC_EMAIL_CHANGE_MESSAGE =
  "If that email is available, a confirmation link has been sent.";
const INVALID_RESET_LINK = "Invalid or expired reset link";
const INVALID_VERIFICATION_LINK = "Invalid or expired verification link";
const INVALID_EMAIL_CHANGE_LINK = "Invalid or expired email change link";

const normalizeEmail = (email: unknown) =>
  String(email ?? "")
    .trim()
    .toLowerCase();

const validateEmail = (email: string) => {
  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError("Please provide a valid email");
  }
};

const validatePassword = (password: string | undefined) => {
  if (!password || password.length < 8) {
    throw new ValidationError("Password must be at least 8 characters");
  }
};

const safeSend = async (send: () => Promise<unknown>) => {
  try {
    await send();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to send auth email:", message);
  }
};

export const createAuthService = ({
  authRepository,
  authTokenRepository,
  authMailer,
}) => {
  const issueToken = async ({ userId, type, minutes }) => {
    await authTokenRepository.invalidateActive(userId, type);

    const rawToken = createRawToken();

    await authTokenRepository.create({
      userId,
      type,
      tokenHash: hashToken(rawToken),
      expiresAt: tokenExpiry(minutes),
    });

    return rawToken;
  };

  const sendVerification = async (user) => {
    if (user.emailVerifiedAt) {
      return;
    }

    const token = await issueToken({
      userId: user._id,
      type: "email_verification",
      minutes: 24 * 60,
    });

    await authMailer.sendVerificationEmail({
      to: user.email,
      name: user.name,
      link: buildAuthLink(`/verify-email/${token}`),
    });
  };

  return {
    async register({ name, email, password }: RegisterInput) {
      if (!name || !email || !password) {
        throw new ValidationError("Please provide all fields");
      }

      const normalizedEmail = normalizeEmail(email);
      validateEmail(normalizedEmail);
      validatePassword(password);

      const existing = await authRepository.findByEmail(normalizedEmail);

      if (existing) {
        if (!existing.emailVerifiedAt) {
          await safeSend(() => sendVerification(existing));
        }

        return { message: GENERIC_REGISTER_MESSAGE };
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      let user;

      try {
        user = await authRepository.create({
          name,
          email: normalizedEmail,
          password: hashedPassword,
        });
      } catch (error) {
        if ((error as { code?: number })?.code === 11000) {
          return { message: GENERIC_REGISTER_MESSAGE };
        }

        throw error;
      }

      await safeSend(() => sendVerification(user));

      return { message: GENERIC_REGISTER_MESSAGE };
    },

    async login({ email, password }: LoginInput) {
      if (!email || !password) {
        throw new ValidationError("Email and password are required");
      }

      const normalizedEmail = normalizeEmail(email);
      const user = await authRepository.findByEmail(normalizedEmail);

      if (!user) {
        throw new UnauthorizedError("Invalid email or password");
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        throw new UnauthorizedError("Invalid email or password");
      }

      const accessToken = jwt.sign(
        {
          userId: user._id,
          purpose: "access",
          tokenVersion: user.tokenVersion ?? 0,
        },
        getJwtSecret(),
        { expiresIn: "1d" },
      );

      return {
        accessToken,
        user: mapAuthUser(user),
      };
    },

    async logout(userId) {
      const user = await authRepository.findById(userId);

      if (!user) {
        throw new NotFoundError("User doesn't exist");
      }
    },

    async getCurrentUser(userId) {
      const user = await authRepository.findById(userId);

      if (!user) {
        throw new NotFoundError("User not found");
      }

      return mapAuthUser(user);
    },

    async changePassword({
      userId,
      currentPassword,
      newPassword,
    }: ChangePasswordInput) {
      if (!currentPassword || !newPassword) {
        throw new ValidationError("Current and new passwords are required");
      }

      validatePassword(newPassword);

      if (currentPassword === newPassword) {
        throw new ValidationError(
          "New password must differ from the current one",
        );
      }

      const user = await authRepository.findByIdWithPassword(userId);

      if (!user) {
        throw new NotFoundError("User not found");
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);

      if (!isMatch) {
        throw new ValidationError("Current password is incorrect");
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await authRepository.updatePassword(userId, hashedPassword);

      return {
        message:
          "Password changed. Other sessions have been signed out. Please log in again.",
      };
    },

    async requestPasswordReset(email) {
      if (!email) {
        throw new ValidationError("Email is required");
      }

      const normalizedEmail = normalizeEmail(email);
      const user = await authRepository.findByEmail(normalizedEmail);

      if (user) {
        await safeSend(async () => {
          const token = await issueToken({
            userId: user._id,
            type: "password_reset",
            minutes: 30,
          });

          await authMailer.sendPasswordReset({
            to: user.email,
            name: user.name,
            link: buildAuthLink(`/reset-password/${token}`),
          });
        });
      }

      return { message: GENERIC_RESET_MESSAGE };
    },

    async resetPassword({ token, newPassword }: ResetPasswordInput) {
      if (!token) {
        throw new ValidationError(INVALID_RESET_LINK);
      }

      validatePassword(newPassword);

      const activeToken = await authTokenRepository.findActive(
        hashToken(token),
        "password_reset",
      );

      if (!activeToken) {
        throw new ValidationError(INVALID_RESET_LINK);
      }

      const consumed = await authTokenRepository.consume(activeToken._id);

      if (!consumed) {
        throw new ValidationError(INVALID_RESET_LINK);
      }

      const user = await authRepository.findById(activeToken.userId);

      if (!user) {
        throw new ValidationError(INVALID_RESET_LINK);
      }

      const hashedPassword = await bcrypt.hash(newPassword as string, 10);
      await authRepository.updatePassword(user._id, hashedPassword);

      return {
        message:
          "Password reset successful. All sessions have been signed out. You can now log in.",
      };
    },

    async verifyEmail({ token }: VerifyEmailInput) {
      if (!token) {
        throw new ValidationError(INVALID_VERIFICATION_LINK);
      }

      const activeToken = await authTokenRepository.findActive(
        hashToken(token),
        "email_verification",
      );

      if (!activeToken) {
        throw new ValidationError(INVALID_VERIFICATION_LINK);
      }

      const consumed = await authTokenRepository.consume(activeToken._id);

      if (!consumed) {
        throw new ValidationError(INVALID_VERIFICATION_LINK);
      }

      const user = await authRepository.findById(activeToken.userId);

      if (!user) {
        throw new ValidationError(INVALID_VERIFICATION_LINK);
      }

      await authRepository.markEmailVerified(user._id);

      return { message: "Email verified successfully. You can now log in." };
    },

    async resendVerification({ email }: ResendVerificationInput) {
      if (!email) {
        throw new ValidationError("Email is required");
      }

      const normalizedEmail = normalizeEmail(email);
      const user = await authRepository.findByEmail(normalizedEmail);

      if (user && !user.emailVerifiedAt) {
        await safeSend(() => sendVerification(user));
      }

      return { message: GENERIC_VERIFICATION_MESSAGE };
    },

    async requestEmailChange({ userId, newEmail }: RequestEmailChangeInput) {
      const normalizedEmail = normalizeEmail(newEmail);
      validateEmail(normalizedEmail);

      const user = await authRepository.findById(userId);

      if (!user) {
        throw new NotFoundError("User not found");
      }

      if (!user.emailVerifiedAt) {
        throw new ValidationError(
          "Verify your current email before changing it",
        );
      }

      if (normalizeEmail(user.email) === normalizedEmail) {
        throw new ValidationError("New email must be different");
      }

      const existing = await authRepository.findByEmail(normalizedEmail);

      if (existing) {
        return { message: GENERIC_EMAIL_CHANGE_MESSAGE };
      }

      await authRepository.setPendingEmail(userId, normalizedEmail);

      await safeSend(async () => {
        const token = await issueToken({
          userId,
          type: "email_change",
          minutes: 60,
        });

        await authMailer.sendEmailChange({
          to: normalizedEmail,
          name: user.name,
          newEmail: normalizedEmail,
          link: buildAuthLink(`/confirm-email-change/${token}`),
        });
      });

      return { message: GENERIC_EMAIL_CHANGE_MESSAGE };
    },

    async confirmEmailChange({ token }: ConfirmEmailChangeInput) {
      if (!token) {
        throw new ValidationError(INVALID_EMAIL_CHANGE_LINK);
      }

      const activeToken = await authTokenRepository.findActive(
        hashToken(token),
        "email_change",
      );

      if (!activeToken) {
        throw new ValidationError(INVALID_EMAIL_CHANGE_LINK);
      }

      const user = await authRepository.findById(activeToken.userId);

      if (!user?.pendingEmail) {
        throw new ValidationError(INVALID_EMAIL_CHANGE_LINK);
      }

      const existing = await authRepository.findByEmail(user.pendingEmail);

      if (existing && String(existing._id) !== String(user._id)) {
        throw new ValidationError("That email is no longer available");
      }

      const consumed = await authTokenRepository.consume(activeToken._id);

      if (!consumed) {
        throw new ValidationError(INVALID_EMAIL_CHANGE_LINK);
      }

      const oldEmail = user.email;
      const newEmail = user.pendingEmail;

      await authRepository.updateEmail(user._id, newEmail);

      await safeSend(() =>
        authMailer.sendEmailChangedNotice({
          to: oldEmail,
          name: user.name,
          oldEmail,
          newEmail,
        }),
      );

      return {
        message:
          "Email changed successfully. Please log in again with your new email.",
      };
    },
  };
};
