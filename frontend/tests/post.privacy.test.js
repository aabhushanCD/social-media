import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_POST_VISIBILITY,
  getPostVisibilityOption,
  POST_VISIBILITY_OPTIONS,
} from "../src/features/post/post.privacy.js";

test("post visibility options match the backend levels", () => {
  assert.deepEqual(
    POST_VISIBILITY_OPTIONS.map((option) => option.value),
    ["public", "friends", "onlyMe"],
  );
  assert.equal(DEFAULT_POST_VISIBILITY, "public");
});

test("privacy option lookup falls back to public", () => {
  assert.equal(getPostVisibilityOption("friends").label, "Friends");
  assert.equal(getPostVisibilityOption("onlyMe").label, "Only me");
  assert.equal(getPostVisibilityOption("unknown").value, "public");
});
