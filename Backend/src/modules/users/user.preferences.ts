export const DEFAULT_PREFERENCES = {
  privacy: {
    profileVisibility: "public",
    allowFriendRequests: true,
    messagePrivacy: "everyone",
  },
  notifications: {
    likes: true,
    comments: true,
  },
};

const mergeObject = (defaults, value) => ({
  ...defaults,
  ...(value && typeof value === "object" ? value : {}),
});

export const normalizePreferences = (preferences) => ({
  privacy: mergeObject(DEFAULT_PREFERENCES.privacy, preferences?.privacy),
  notifications: mergeObject(
    DEFAULT_PREFERENCES.notifications,
    preferences?.notifications,
  ),
});
