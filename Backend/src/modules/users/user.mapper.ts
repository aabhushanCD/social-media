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

type HighlightSource = {
  _id?: unknown;
  post?: {
    _id?: unknown;
    content?: string;
    media?: Array<{ url?: string; thumbnail?: string; type?: string }>;
  } | null;
  meidaIndex?: number;
  memo?: string;
  type?: string;
};

export const mapHighlight = (highlight: HighlightSource) => {
  const post = highlight?.post;
  const mediaIndex = Number(highlight?.meidaIndex ?? 0);
  const media = post?.media?.[mediaIndex];

  return {
    id: highlight?._id ? String(highlight._id) : null,
    postId: post?._id || null,
    caption: post?.content || "",
    mediaUrl: media?.url || null,
    thumbnail: media?.thumbnail || null,
    mediaType: media?.type || highlight?.type || "image",
    memo: highlight?.memo || "",
    type: media?.type || highlight?.type || "image",
  };
};

export const mapHighlights = (highlights: HighlightSource[] = []) =>
  highlights.map(mapHighlight);
