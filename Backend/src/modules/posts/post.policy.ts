export const POST_VISIBILITY_LEVELS = ["public", "friends", "onlyMe"] as const;

export type PostVisibility = (typeof POST_VISIBILITY_LEVELS)[number];

export const isPostVisibility = (value: unknown): value is PostVisibility =>
  POST_VISIBILITY_LEVELS.includes(value as PostVisibility);

export const normalizePostVisibility = (
  value: unknown,
  fallback: PostVisibility = "public",
): PostVisibility => (isPostVisibility(value) ? value : fallback);

export const isMissingPostVisibility = (value: unknown) =>
  value === undefined || value === null || value === "";

export const isPostVisibleToViewer = ({
  visibility,
  creatorId,
  viewerId,
  isFriend = false,
}: {
  visibility?: unknown;
  creatorId?: unknown;
  viewerId?: string;
  isFriend?: boolean;
}): boolean => {
  if (isMissingPostVisibility(visibility)) {
    return true;
  }

  if (viewerId && String(creatorId) === String(viewerId)) {
    return true;
  }

  if (!isPostVisibility(visibility)) {
    return false;
  }

  if (!viewerId) {
    return visibility === "public";
  }

  if (visibility === "public") {
    return true;
  }

  if (visibility === "friends") {
    return Boolean(isFriend);
  }

  return false;
};

export const buildPostVisibilityFilter = ({
  viewerId,
  friendIds = [],
}: {
  viewerId: string;
  friendIds?: string[];
}) => ({
  $or: [
    { creatorId: viewerId },
    { visibility: { $in: ["public", null] } },
    ...(friendIds.length > 0
      ? [{ visibility: "friends", creatorId: { $in: friendIds } }]
      : []),
  ],
});
