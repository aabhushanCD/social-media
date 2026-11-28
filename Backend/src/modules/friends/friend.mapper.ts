const toFriendSummary = (user) => ({
  _id: user?._id,
  name: user?.name,
  email: user?.email,
  imageUrl: user?.imageUrl,
});

export const mapFriendList = (users = []) =>
  users.filter(Boolean).map(toFriendSummary);

export const mapRequestList = (users = []) =>
  users.filter(Boolean).map(toFriendSummary);
