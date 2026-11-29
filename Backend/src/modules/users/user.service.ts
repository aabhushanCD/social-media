import { normalizePreferences } from "./user.preferences.js";

export const createUserService = ({ userRepository }) => ({
  async getById(userId, options) {
    return userRepository.findById(userId, options);
  },

  async getAuthUser(userId) {
    return userRepository.findAuthUser(userId);
  },

  async listOtherUsers(userId, options) {
    return userRepository.listOtherUsers(userId, options);
  },

  async listUsersExcluding(userId, excludedIds, options) {
    return userRepository.listUsersExcluding(userId, excludedIds, options);
  },

  async searchUsers(text, excludeId) {
    return userRepository.searchByName(text, excludeId);
  },

  async getPreferences(userId) {
    const user = await userRepository.findPreferencesById(userId);
    return normalizePreferences(user?.preferences);
  },
});
