export interface AuthUserDto {
  userId: unknown;
  email?: string;
  name?: string;
  imageUrl?: string;
  phoneNumber?: number;
  address?: string;
  preferences?: unknown;
  bio?: string;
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
  id: string;
  token: string;
  newPass?: string;
}

export interface ChangePasswordInput {
  userId: string;
  currentPassword?: string;
  newPassword?: string;
}
