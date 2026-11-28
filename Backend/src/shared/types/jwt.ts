import type { JwtPayload } from "jsonwebtoken";

export interface AccessTokenPayload extends JwtPayload {
  userId: string;
  purpose: "access";
}

export interface PasswordResetTokenPayload extends JwtPayload {
  userId: string;
  purpose: "password-reset";
}
