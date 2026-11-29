import { createAuthController } from "./auth.controller.js";
import { createAuthMailer } from "./auth.mailer.js";
import { createAuthRepository } from "./auth.repository.js";
import { createAuthRouter } from "./auth.routes.js";
import { createAuthService } from "./auth.service.js";
import { AuthToken } from "./auth.token.model.js";
import { createAuthTokenRepository } from "./auth.token.repository.js";
import User from "../users/user.model.js";

export const createAuthModule = ({ verifyToken }) => {
  const authRepository = createAuthRepository({ UserModel: User });
  const authTokenRepository = createAuthTokenRepository({
    AuthTokenModel: AuthToken,
  });
  const authMailer = createAuthMailer();
  const authService = createAuthService({
    authRepository,
    authTokenRepository,
    authMailer,
  });
  const authController = createAuthController({ authService });

  return {
    router: createAuthRouter({ authController, verifyToken }),
    service: authService,
    repository: authRepository,
  };
};
