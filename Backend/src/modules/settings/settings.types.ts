export interface PrivacySettingsInput {
  profileVisibility?: string;
  allowFriendRequests?: boolean;
  messagePrivacy?: string;
}

export interface NotificationSettingsInput {
  likes?: boolean;
  comments?: boolean;
}
