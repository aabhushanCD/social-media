import { UnauthorizedError } from "../../shared/errors/app-error.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 24 * 60 * 60 * 1000,
});

export const createAuthController = ({ authService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async register(req, res) {
      const result = await authService.register(req.body);
      return res.status(201).json({
        success: true,
        ...result,
      });
    },

    async login(req, res) {
      const { accessToken, user } = await authService.login(req.body);

      res.cookie("accessToken", accessToken, cookieOptions());

      return res.status(200).json({
        success: true,
        message: "Successfully login!",
        user,
      });
    },

    async logout(req, res) {
      await authService.logout(getUserId(req));

      res.cookie("accessToken", "", {
        ...cookieOptions(),
        maxAge: 0,
      });

      return res.status(200).json({
        success: true,
        message: "Logout Successfully!",
      });
    },

    async changePassword(req, res) {
      const result = await authService.changePassword({
        userId: getUserId(req),
        currentPassword: req.body.currentPassword,
        newPassword: req.body.newPassword,
      });

      res.cookie("accessToken", "", {
        ...cookieOptions(),
        maxAge: 0,
      });

      return res.status(200).json({
        success: true,
        ...result,
      });
    },

    async me(req, res) {
      const user = await authService.getCurrentUser(getUserId(req));

      return res.status(200).json({
        success: true,
        user,
        message: "Authorized User",
      });
    },

    async sendPassResetMail(req, res) {
      const result = await authService.requestPasswordReset(req.body.email);
      return res.status(200).json({ success: true, ...result });
    },

    async resetPassword(req, res) {
      const newPass =
        req.body?.newPass ??
        req.body?.password ??
        (typeof req.body === "string" ? req.body : undefined);

      const result = await authService.resetPassword({
        id: req.params.id,
        token: req.params.token,
        newPass,
      });

      return res.status(200).json({ success: true, ...result });
    },
  };
};
