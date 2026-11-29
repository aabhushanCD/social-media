import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import { mapAuthUser } from "../users/user.mapper.js";
import { getJwtSecret } from "../../config/env.js";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "./auth.types.js";

export const createAuthService = ({ authRepository, authMailer }) => ({
  async register({ name, email, password }: RegisterInput) {
    if (!name || !email || !password) {
      throw new ValidationError("Please provide all fields");
    }

    if (password.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }

    const existing = await authRepository.findByEmail(email);

    if (existing) {
      throw new ValidationError("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await authRepository.create({
      name,
      email,
      password: hashedPassword,
    });

    return { message: "Successfully Created Account" };
  },

  async login({ email, password }: LoginInput) {
    if (!email || !password) {
      throw new ValidationError("Required all fields");
    }

    const user = await authRepository.findByEmail(email);

    if (!user) {
      throw new ValidationError("user not found");
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      throw new ValidationError("Try Again!");
    }

    const accessToken = jwt.sign(
      { userId: user._id, purpose: "access" },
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

    if (newPassword.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }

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

    return { message: "Password changed. Please log in again." };
  },

  async requestPasswordReset(email) {
    if (!email) {
      throw new ValidationError("Email is required");
    }

    const user = await authRepository.findByEmail(email);

    if (!user) {
      throw new NotFoundError("Provide a valid Mail");
    }

    const token = jwt.sign(
      { userId: user._id, purpose: "password-reset" },
      getJwtSecret(),
      { expiresIn: "15m" },
    );

    await authMailer.sendPasswordReset({
      to: user.email,
      userId: user._id,
      token,
    });

    return { message: "Successfully Send Reset Link" };
  },

  async resetPassword({ id, token, newPass }: ResetPasswordInput) {
    assertObjectId(id, "user id");

    if (!newPass || newPass.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }

    let decoded;

    try {
      decoded = jwt.verify(token, getJwtSecret()) as {
        purpose?: string;
        userId?: string;
      };
    } catch {
      throw new ValidationError("Invalid or expired token");
    }

    if (decoded.purpose !== "password-reset") {
      throw new ValidationError("Invalid reset token");
    }

    if (String(decoded.userId) !== String(id)) {
      throw new ValidationError("Unauthorized request");
    }

    const user = await authRepository.findById(id);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    const hashedPassword = await bcrypt.hash(newPass, 10);
    await authRepository.updatePassword(id, hashedPassword);

    return { message: "Password reset successful. You can now log in." };
  },
});
