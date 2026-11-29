import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createCommentService } from "../src/modules/posts/comment.service.js";
import { NotFoundError } from "../src/shared/errors/app-error.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createHarness = ({ hidden }: { hidden: boolean }) => {
  const uploads: string[] = [];
  const postId = objectId();
  const post = {
    _id: postId,
    creatorId: objectId(),
    visibility: hidden ? "onlyMe" : "public",
  };

  const service = createCommentService({
    commentRepository: {
      async findById() {
        return { _id: objectId(), postId, creatorId: objectId(), likes: [] };
      },
      async listByPost() {
        return [];
      },
      async create(data) {
        return data;
      },
      async findPopulatedById() {
        return null;
      },
      async updateText() {
        return {};
      },
      async setLike() {
        return { likes: [] };
      },
      async deleteById() {},
    },
    postRepository: {
      async findById() {
        return post;
      },
      async addComment() {},
      async removeComment() {},
    },
    mediaService: {
      async upload(path) {
        uploads.push(path);
        return { secure_url: "https://cdn.test/comment.jpg" };
      },
    },
    eventBus: { emit: () => {} },
    postService: {
      async assertCanViewPost(candidate) {
        if (hidden) {
          throw new NotFoundError("Post not found");
        }
        return candidate;
      },
    },
  });

  return { service, postId, uploads };
};

test("list and create reject a hidden post before uploading", async () => {
  const { service, postId, uploads } = createHarness({ hidden: true });

  await assert.rejects(
    () => service.list(postId, objectId()),
    /Post not found/,
  );
  await assert.rejects(
    () =>
      service.create({
        postId,
        userId: objectId(),
        text: "Hi",
        file: { path: "temp.jpg" } as Express.Multer.File,
      }),
    /Post not found/,
  );

  assert.deepEqual(uploads, []);
});

test("edit rejects a comment on a hidden post", async () => {
  const { service } = createHarness({ hidden: true });

  await assert.rejects(
    () =>
      service.edit({
        commentId: objectId(),
        userId: objectId(),
        text: "Updated",
      }),
    /Post not found/,
  );
});

test("like rejects a comment on a hidden post", async () => {
  const { service } = createHarness({ hidden: true });

  await assert.rejects(
    () => service.toggleLike({ commentId: objectId(), userId: objectId() }),
    /Post not found/,
  );
});
