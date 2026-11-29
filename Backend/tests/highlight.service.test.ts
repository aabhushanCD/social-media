import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createHighlightService } from "../src/modules/users/highlight.service.js";
import { mapHighlights } from "../src/modules/users/user.mapper.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createHarness = ({
  removedUser = { highlight: [] },
}: {
  removedUser?: { highlight: unknown[] } | null;
} = {}) => {
  const calls: Array<{ userId: string; highlightId: string }> = [];

  const service = createHighlightService({
    userRepository: {
      async removeHighlight(userId, highlightId) {
        calls.push({ userId, highlightId });
        return removedUser;
      },
    },
    postService: {},
  });

  return { service, calls };
};

test("deleteHighlight removes a highlight for its owner", async () => {
  const { service, calls } = createHarness();
  const userId = objectId();
  const highlightId = objectId();

  const result = await service.deleteHighlight({ userId, highlightId });

  assert.deepEqual(calls, [{ userId, highlightId }]);
  assert.deepEqual(result, { highlightId });
});

test("deleteHighlight returns not found when the highlight does not belong to the user", async () => {
  const { service } = createHarness({ removedUser: null });

  await assert.rejects(
    () =>
      service.deleteHighlight({
        userId: objectId(),
        highlightId: objectId(),
      }),
    /Highlight not found/,
  );
});

test("deleteHighlight validates the highlight id", async () => {
  const { service } = createHarness();

  await assert.rejects(
    () =>
      service.deleteHighlight({
        userId: objectId(),
        highlightId: "not-an-id",
      }),
    /highlight id/,
  );
});

test("mapHighlights exposes the highlight id and media type", () => {
  const highlightId = objectId();

  const mapped = mapHighlights([
    {
      _id: highlightId,
      post: {
        _id: objectId(),
        content: "Caption",
        media: [{ url: "https://cdn.test/video.mp4", type: "video" }],
      },
      meidaIndex: 0,
      memo: "Travel",
      type: "image",
    },
  ]);

  assert.equal(mapped[0].id, highlightId);
  assert.equal(mapped[0].mediaType, "video");
  assert.equal(mapped[0].type, "video");
  assert.equal(mapped[0].memo, "Travel");
  assert.equal(mapped[0].caption, "Caption");
});
