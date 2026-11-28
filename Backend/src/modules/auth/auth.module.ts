import { createAuthController } from "./auth.controller.js";
import { createAuthMailer } from "./auth.mailer.js";
import { createAuthRepository } from "./auth.repository.js";
import { createAuthRouter } from "./auth.routes.js";
import { createAuthService } from "./auth.service.js";
import User from "../users/user.model.js";

export const createAuthModule = ({ verifyToken }) => {
  const authRepository = createAuthRepository({ UserModel: User });
  const authMailer = createAuthMailer();
  const authService = createAuthService({ authRepository, authMailer });
  const authController = createAuthController({ authService });

  return {
    router: createAuthRouter({ authController, verifyToken }),
    service: authService,
    repository: authRepository,
  };
};
