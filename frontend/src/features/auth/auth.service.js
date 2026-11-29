import { api } from "@/api/axios";

export const loginApi = (data) => {
  return api.post("/auth/login", data);
};

export const registerApi = (data) => {
  return api.post("/auth/register", data);
};

export const logOutApi = () => {
  return api.post("/auth/logout");
};

export const meApi = () => {
  return api.get("/auth/me");
};

export const sendPassResetMail = (data) => {
  return api.post("/auth/sendPassResetMail", data);
};

export const resetPassword = ({ token, password }) => {
  return api.post(`/auth/reset-password/${token}`, {
    newPassword: password,
  });
};

export const verifyEmail = (token) => {
  return api.post("/auth/verify-email", { token });
};

export const resendVerification = (email) => {
  return api.post("/auth/resend-verification", { email });
};

export const requestEmailChange = (newEmail) => {
  return api.post("/auth/request-email-change", { newEmail });
};

export const confirmEmailChange = (token) => {
  return api.post("/auth/confirm-email-change", { token });
};
