import { normalizePreferences } from "./user.preferences.js";

export const mapAuthUser = (user) => ({
  userId: user?._id,
  email: user?.email,
  name: user?.name,
  imageUrl: user?.imageUrl,
  phoneNumber: user?.phoneNumber,
  address: user?.address,
  preferences: normalizePreferences(user?.preferences),
  bio: user?.bio,
  emailVerifiedAt: user?.emailVerifiedAt ?? null,
});

export const mapProfileUser = (user, totalFriends = 0) => ({
  _id: user?._id,
  name: user?.name || "",
  imageUrl: user?.imageUrl || "",
  bio: user?.bio || "",
  totalFriends,
});

export const mapHighlight = (highlight) => {
  const post = highlight?.post;
  const media = post?.media?.[highlight?.meidaIndex];

  return {
    postId: post?._id || null,
    caption: post?.content || "",
    mediaUrl: media?.url || null,
    memo: highlight?.memo || "",
    type: media?.type || highlight?.type || "image",
  };
};

export const mapHighlights = (highlights = []) => highlights.map(mapHighlight);
