import {
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { mapAuthUser } from "../users/user.mapper.js";
import { normalizePreferences } from "../users/user.preferences.js";
import type {
  NotificationSettingsInput,
  PrivacySettingsInput,
} from "./settings.types.js";

const PROFILE_VISIBILITY = ["public", "friends"];
const MESSAGE_PRIVACY = ["everyone", "friends"];

export const createSettingsService = ({ userRepository }) => ({
  async getSettings(userId) {
    const user = await userRepository.findPreferencesById(userId);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    return { preferences: normalizePreferences(user.preferences) };
  },

  async updatePrivacy(userId: string, input: PrivacySettingsInput = {}) {
    const updates: Record<string, unknown> = {};

    if (input.profileVisibility !== undefined) {
      if (!PROFILE_VISIBILITY.includes(input.profileVisibility)) {
        throw new ValidationError("Invalid profile visibility");
      }
      updates.profileVisibility = input.profileVisibility;
    }

    if (input.allowFriendRequests !== undefined) {
      if (typeof input.allowFriendRequests !== "boolean") {
        throw new ValidationError("allowFriendRequests must be a boolean");
      }
      updates.allowFriendRequests = input.allowFriendRequests;
    }

    if (input.messagePrivacy !== undefined) {
      if (!MESSAGE_PRIVACY.includes(input.messagePrivacy)) {
        throw new ValidationError("Invalid message privacy");
      }
      updates.messagePrivacy = input.messagePrivacy;
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError("Nothing changed");
    }

    const current = await userRepository.findPreferencesById(userId);

    if (!current) {
      throw new NotFoundError("User not found");
    }

    const preferences = normalizePreferences(current.preferences);
    preferences.privacy = { ...preferences.privacy, ...updates };

    const user = await userRepository.updatePreferences(userId, preferences);

    return mapAuthUser(user);
  },

  async updateNotifications(
    userId: string,
    input: NotificationSettingsInput = {},
  ) {
    const updates: Record<string, boolean> = {};

    for (const key of ["likes", "comments"] as const) {
      if (input[key] !== undefined) {
        if (typeof input[key] !== "boolean") {
          throw new ValidationError(`${key} must be a boolean`);
        }
        updates[key] = input[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError("Nothing changed");
    }

    const current = await userRepository.findPreferencesById(userId);

    if (!current) {
      throw new NotFoundError("User not found");
    }

    const preferences = normalizePreferences(current.preferences);
    preferences.notifications = {
      ...preferences.notifications,
      ...updates,
    };

    const user = await userRepository.updatePreferences(userId, preferences);

    return mapAuthUser(user);
  },
});
