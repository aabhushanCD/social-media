export interface AuthUserDto {
  userId: unknown;
  email?: string;
  name?: string;
  imageUrl?: string;
  phoneNumber?: number;
  address?: string;
  preferences?: unknown;
  bio?: string;
  emailVerifiedAt?: Date | null;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword?: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface ResendVerificationInput {
  email: string;
}

export interface RequestEmailChangeInput {
  userId: string;
  newEmail: string;
}

export interface ConfirmEmailChangeInput {
  token: string;
}

export interface ChangePasswordInput {
  userId: string;
  currentPassword?: string;
  newPassword?: string;
}
