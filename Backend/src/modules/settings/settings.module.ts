import { createSettingsController } from "./settings.controller.js";
import { createSettingsRouter } from "./settings.routes.js";
import { createSettingsService } from "./settings.service.js";

export const createSettingsModule = ({ userRepository, verifyToken }) => {
  const settingsService = createSettingsService({ userRepository });
  const settingsController = createSettingsController({ settingsService });

  return {
    router: createSettingsRouter({
      settingsController,
      verifyToken,
    }),
    service: settingsService,
  };
};
