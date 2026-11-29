import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createPostService } from "../src/modules/posts/post.service.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createHarness = ({
  result = null,
}: {
  result?: {
    total: number;
    users: Array<Record<string, unknown>>;
  } | null;
} = {}) => {
  const calls: Array<{
    postId: string;
    options: { limit: number };
  }> = [];
  const viewerId = objectId();

  const service = createPostService({
    postRepository: {
      findById: async () => ({
        _id: objectId(),
        creatorId: viewerId,
        visibility: "public",
      }),
      findLikes: async (postId, options) => {
        calls.push({ postId, options });
        return result;
      },
    },
    commentRepository: {},
    mediaService: {},
    eventBus: {
      emit: () => {},
    },
    friendService: {},
  });

  return { service, calls, viewerId };
};

test("returns mapped post likers without private fields", async () => {
  const postId = objectId();
  const { service, viewerId } = createHarness({
    result: {
      total: 2,
      users: [
        {
          _id: objectId(),
          name: "Aabhashan",
          imageUrl: "https://cdn.test/a.jpg",
          email: "private@example.com",
          password: "secret",
        },
        {
          _id: objectId(),
          name: "Sita",
          imageUrl: "",
        },
      ],
    },
  });

  const likes = await service.getLikes(postId, viewerId, { limit: "50" });

  assert.equal(likes.total, 2);
  assert.equal(likes.returned, 2);
  assert.equal(likes.hasMore, false);
  assert.equal(likes.users[0].name, "Aabhashan");
  assert.equal(likes.users[0].imageUrl, "https://cdn.test/a.jpg");
  assert.equal("email" in likes.users[0], false);
  assert.equal("password" in likes.users[0], false);
});

test("returns an empty list for a post with no likes", async () => {
  const { service, viewerId } = createHarness({
    result: { total: 0, users: [] },
  });

  const likes = await service.getLikes(objectId(), viewerId);

  assert.equal(likes.total, 0);
  assert.equal(likes.returned, 0);
  assert.equal(likes.hasMore, false);
  assert.deepEqual(likes.users, []);
});

test("throws when the post does not exist", async () => {
  const { service, viewerId } = createHarness({ result: null });

  await assert.rejects(
    () => service.getLikes(objectId(), viewerId),
    /Post not found/,
  );
});

test("clamps the likes limit and validates the post id", async () => {
  const postId = objectId();
  const { service, calls, viewerId } = createHarness({
    result: { total: 1, users: [{ _id: objectId(), name: "A" }] },
  });

  await service.getLikes(postId, viewerId, { limit: "1000" });
  await service.getLikes(postId, viewerId, { limit: "invalid" });

  assert.equal(calls[0].options.limit, 100);
  assert.equal(calls[1].options.limit, 50);

  await assert.rejects(
    () => service.getLikes("not-an-id", viewerId),
    /post id/,
  );
});
