import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createProfileService } from "../src/modules/users/profile.service.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const makeHighlight = (visibility, memo) => ({
  post: {
    _id: objectId(),
    content: memo,
    visibility,
    media: [{ url: "https://cdn.test/media.jpg", type: "image" }],
  },
  meidaIndex: 0,
  memo,
  type: "image",
});

const createHarness = ({
  areFriends = false,
  profileVisibility = "public",
  highlights = [],
}: {
  areFriends?: boolean;
  profileVisibility?: string;
  highlights?: unknown[];
} = {}) => {
  const userId = objectId();
  const requesterId = objectId();
  const calls: { isFriend?: boolean } = {};

  const service = createProfileService({
    userRepository: {
      async findProfileById() {
        return {
          _id: userId,
          name: "Profile User",
          imageUrl: "",
          bio: "bio",
          preferences: { privacy: { profileVisibility } },
          highlight: highlights,
        };
      },
    },
    postService: {
      async getPostsByCreator(
        _viewerId,
        _creatorId,
        options: { isFriend?: boolean } = {},
      ) {
        calls.isFriend = options.isFriend;
        return [];
      },
    },
    friendService: {
      async areFriends() {
        return areFriends;
      },
      async countFriends() {
        return 0;
      },
    },
    mediaService: {},
  });

  return { service, requesterId, userId, calls };
};

test("public profile hides friends-only highlights from non-friends", async () => {
  const publicHighlight = makeHighlight("public", "Public");
  const friendHighlight = makeHighlight("friends", "Friends");
  const privateHighlight = makeHighlight("onlyMe", "Private");
  const { service, requesterId, userId, calls } = createHarness({
    areFriends: false,
    highlights: [publicHighlight, friendHighlight, privateHighlight],
  });

  const result = await service.getUserProfile(requesterId, userId);

  assert.equal(result.restricted, false);
  assert.equal(calls.isFriend, false);
  assert.equal(result.highlights.length, 1);
  assert.equal(result.highlights[0].memo, "Public");
});

test("friends see friends and public highlights but not onlyMe", async () => {
  const { service, requesterId, userId, calls } = createHarness({
    areFriends: true,
    highlights: [
      makeHighlight("public", "Public"),
      makeHighlight("friends", "Friends"),
      makeHighlight("onlyMe", "Private"),
    ],
  });

  const result = await service.getUserProfile(requesterId, userId);

  assert.equal(calls.isFriend, true);
  assert.deepEqual(
    result.highlights.map((highlight) => highlight.memo),
    ["Public", "Friends"],
  );
});

test("friends-only profiles return the restricted payload to non-friends", async () => {
  const { service, requesterId, userId } = createHarness({
    areFriends: false,
    profileVisibility: "friends",
    highlights: [makeHighlight("public", "Public")],
  });

  const result = await service.getUserProfile(requesterId, userId);

  assert.equal(result.restricted, true);
  assert.deepEqual(result.posts, []);
  assert.deepEqual(result.highlights, []);
});
