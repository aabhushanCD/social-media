import test from "node:test";
import assert from "node:assert/strict";

import { createSettingsService } from "../src/modules/settings/settings.service.js";
import { normalizePreferences } from "../src/modules/users/user.preferences.js";

type Preferences = {
  privacy: {
    profileVisibility: string;
    allowFriendRequests: boolean;
    messagePrivacy: string;
  };
  notifications: {
    likes: boolean;
    comments: boolean;
  };
};

const createHarness = () => {
  let preferences = {} as Preferences;

  const service = createSettingsService({
    userRepository: {
      findPreferencesById: async () => ({ preferences }),
      updatePreferences: async (userId, next) => {
        preferences = next;
        return {
          _id: userId,
          name: "Test User",
          email: "test@example.com",
          preferences: next,
        };
      },
    },
  });

  return { service, getPreferences: () => preferences };
};

test("normalizes missing preferences to defaults", () => {
  const normalized = normalizePreferences(undefined);

  assert.equal(normalized.privacy.profileVisibility, "public");
  assert.equal(normalized.privacy.allowFriendRequests, true);
  assert.equal(normalized.privacy.messagePrivacy, "everyone");
  assert.equal(normalized.notifications.likes, true);
  assert.equal(normalized.notifications.comments, true);
});

test("returns default settings for an existing user", async () => {
  const { service } = createHarness();
  const result = await service.getSettings("user-1");

  assert.equal(result.preferences.privacy.profileVisibility, "public");
  assert.equal(result.preferences.notifications.likes, true);
});

test("updates privacy settings and returns normalized preferences", async () => {
  const { service, getPreferences } = createHarness();

  const user = await service.updatePrivacy("user-1", {
    profileVisibility: "friends",
    allowFriendRequests: false,
    messagePrivacy: "friends",
  });

  assert.equal(getPreferences().privacy.profileVisibility, "friends");
  assert.equal(getPreferences().privacy.allowFriendRequests, false);
  assert.equal(getPreferences().privacy.messagePrivacy, "friends");
  assert.equal(user.preferences.privacy.profileVisibility, "friends");
  assert.equal(user.preferences.notifications.likes, true);
});

test("rejects invalid privacy values", async () => {
  const { service } = createHarness();

  await assert.rejects(
    () => service.updatePrivacy("user-1", { profileVisibility: "everyone" }),
    /Invalid profile visibility/,
  );
});

test("updates notification settings", async () => {
  const { service, getPreferences } = createHarness();

  const user = await service.updateNotifications("user-1", {
    likes: false,
  });

  assert.equal(getPreferences().notifications.likes, false);
  assert.equal(getPreferences().notifications.comments, true);
  assert.equal(user.preferences.notifications.likes, false);
});

test("rejects empty settings changes", async () => {
  const { service } = createHarness();

  await assert.rejects(
    () => service.updateNotifications("user-1", {}),
    /Nothing changed/,
  );
});
