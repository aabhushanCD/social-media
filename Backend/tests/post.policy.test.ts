import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPostVisibilityFilter,
  isPostVisibility,
  isPostVisibleToViewer,
  POST_VISIBILITY_LEVELS,
} from "../src/modules/posts/post.policy.js";

const author = "author-1";
const friend = "friend-1";
const stranger = "stranger-1";

test("visibility values are limited to public, friends, and onlyMe", () => {
  assert.deepEqual(POST_VISIBILITY_LEVELS, ["public", "friends", "onlyMe"]);
  assert.equal(isPostVisibility("public"), true);
  assert.equal(isPostVisibility("friends"), true);
  assert.equal(isPostVisibility("onlyMe"), true);
  assert.equal(isPostVisibility("everyone"), false);
  assert.equal(isPostVisibility(""), false);
});

test("public and legacy posts are visible to every viewer", () => {
  for (const visibility of ["public", undefined, null]) {
    assert.equal(
      isPostVisibleToViewer({
        visibility,
        creatorId: author,
        viewerId: friend,
      }),
      true,
    );
    assert.equal(
      isPostVisibleToViewer({
        visibility,
        creatorId: author,
        viewerId: stranger,
      }),
      true,
    );
    assert.equal(
      isPostVisibleToViewer({
        visibility,
        creatorId: author,
        viewerId: undefined,
      }),
      true,
    );
  }
});

test("friends posts are visible to the author and accepted friends only", () => {
  assert.equal(
    isPostVisibleToViewer({
      visibility: "friends",
      creatorId: author,
      viewerId: author,
    }),
    true,
  );
  assert.equal(
    isPostVisibleToViewer({
      visibility: "friends",
      creatorId: author,
      viewerId: friend,
      isFriend: true,
    }),
    true,
  );
  assert.equal(
    isPostVisibleToViewer({
      visibility: "friends",
      creatorId: author,
      viewerId: stranger,
      isFriend: false,
    }),
    false,
  );
  assert.equal(
    isPostVisibleToViewer({
      visibility: "friends",
      creatorId: author,
      viewerId: undefined,
    }),
    false,
  );
});

test("onlyMe posts are visible only to the author", () => {
  assert.equal(
    isPostVisibleToViewer({
      visibility: "onlyMe",
      creatorId: author,
      viewerId: author,
    }),
    true,
  );
  assert.equal(
    isPostVisibleToViewer({
      visibility: "onlyMe",
      creatorId: author,
      viewerId: friend,
      isFriend: true,
    }),
    false,
  );
});

test("unknown visibility fails closed", () => {
  assert.equal(
    isPostVisibleToViewer({
      visibility: "everyone",
      creatorId: author,
      viewerId: stranger,
    }),
    false,
  );
});

test("visibility filters include owner, public, and friend branches", () => {
  assert.deepEqual(
    buildPostVisibilityFilter({ viewerId: author, friendIds: [friend] }),
    {
      $or: [
        { creatorId: author },
        { visibility: { $in: ["public", null] } },
        { visibility: "friends", creatorId: { $in: [friend] } },
      ],
    },
  );

  assert.deepEqual(buildPostVisibilityFilter({ viewerId: author }), {
    $or: [{ creatorId: author }, { visibility: { $in: ["public", null] } }],
  });
});
