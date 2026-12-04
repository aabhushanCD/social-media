import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs/promises";
import type { Server } from "node:http";
import path from "path";
import { Readable } from "node:stream";
import express, { type NextFunction } from "express";
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from "express";
import mongoose from "mongoose";

import { ValidationError } from "../src/shared/errors/app-error.js";
import { errorHandler } from "../src/shared/http/error-handler.js";
import { uploadCommentImage } from "../src/middleware/multer.js";
import { createPostService } from "../src/modules/posts/post.service.js";
import { createCommentService } from "../src/modules/posts/comment.service.js";
import { createMessageService } from "../src/modules/messages/message.service.js";
import { createProfileService } from "../src/modules/users/profile.service.js";
import {
  assertUploadedFiles,
  resolveMediaType,
} from "../src/shared/media/upload-policy.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

type FakeFile = {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  stream: Readable;
  destination: string;
  filename: string;
  path: string;
  buffer: Buffer;
};

const imageFile = (overrides: Partial<FakeFile> = {}): FakeFile => ({
  fieldname: "media",
  originalname: "photo.png",
  encoding: "7bit",
  mimetype: "image/png",
  size: 1024,
  stream: Readable.from([]),
  destination: "public/uploads",
  filename: "photo.png",
  path: "/tmp/photo.png",
  buffer: Buffer.alloc(0),
  ...overrides,
});

const startUploadServer = async () => {
  const app = express();

  app.post("/upload", uploadCommentImage, (req, res) => {
    res.status(200).json({ filename: req.file?.filename ?? null });
  });
  app.use(errorHandler);

  const server = await new Promise<Server>((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const address = server.address();

  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Could not start upload test server");
  }

  return {
    server,
    url: `http://127.0.0.1:${address.port}/upload`,
  };
};

const closeServer = (server: Server) =>
  new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

test("resolves media type from MIME type and extension", () => {
  assert.equal(resolveMediaType("image/png", "PHOTO.PNG"), "image");
  assert.equal(resolveMediaType("video/mp4", "clip.mp4"), "video");
  assert.equal(resolveMediaType("application/pdf", "doc.pdf"), null);
  assert.equal(resolveMediaType("image/png", "doc.pdf"), null);
});

test("rejects unsupported, oversized, and excessive uploads", () => {
  process.env.UPLOAD_MAX_IMAGE_MB = "1";

  try {
    assert.throws(
      () =>
        assertUploadedFiles({
          files: [imageFile({ size: 2 * 1024 * 1024 })],
          allowedTypes: ["image"],
        }),
      /1 MB or less/,
    );

    assert.throws(
      () =>
        assertUploadedFiles({
          files: [
            imageFile({
              originalname: "doc.pdf",
              mimetype: "application/pdf",
            }),
          ],
          allowedTypes: ["image"],
        }),
      /supported image and video/,
    );

    assert.throws(
      () =>
        assertUploadedFiles({
          files: [imageFile(), imageFile()],
          allowedTypes: ["image"],
          maxFiles: 1,
        }),
      /at most 1/,
    );
  } finally {
    delete process.env.UPLOAD_MAX_IMAGE_MB;
  }
});

test("post uploads use normalized media types and clean up on failure", async () => {
  const uploads: Array<{ path: string; type: string }> = [];
  const cleaned: FakeFile[] = [];

  const service = createPostService({
    postRepository: {
      async create(data) {
        return { _id: objectId(), ...data };
      },
    },
    mediaService: {
      async upload(path, type) {
        uploads.push({ path, type });
        return {
          secure_url: "https://cdn.test/photo.png",
          public_id: "photo",
          resource_type: "image",
        };
      },
      async cleanupFiles(files) {
        cleaned.push(...files);
      },
    },
    commentRepository: {},
    friendService: {},
    eventBus: { emit() {} },
  });

  const post = await service.createPost({
    userId: objectId(),
    content: "A photo",
    files: [imageFile()],
  });

  assert.equal(post.media[0].type, "image");
  assert.equal(post.media[0].publicId, "photo");
  assert.deepEqual(uploads, [{ path: "/tmp/photo.png", type: "image" }]);

  cleaned.length = 0;
  await assert.rejects(
    () =>
      service.createPost({
        userId: objectId(),
        content: "A document",
        files: [
          imageFile({
            originalname: "doc.pdf",
            mimetype: "application/pdf",
          }),
        ],
      }),
    /supported image and video/,
  );

  assert.equal(cleaned.length, 1);
});

test("comment uploads store deletable metadata and delete removes the asset", async () => {
  const state = { created: null as Record<string, unknown> | null };
  const deleted: Array<Record<string, unknown>> = [];
  const postId = objectId();
  const creatorId = objectId();
  const commentId = objectId();

  const service = createCommentService({
    commentRepository: {
      async create(data) {
        state.created = data;
        return { _id: commentId, ...data };
      },
      async findPopulatedById(id) {
        return { _id: id, ...state.created };
      },
      async findById() {
        return {
          _id: commentId,
          postId,
          creatorId,
          imageUrl: "https://cdn.test/comment.png",
          imagePublicId: "comment-image",
          imageType: "image",
        };
      },
      async deleteById() {},
    },
    postRepository: {
      async findById() {
        return { _id: postId, creatorId: objectId() };
      },
      async addComment() {},
      async removeComment() {},
    },
    mediaService: {
      async upload() {
        return {
          secure_url: "https://cdn.test/comment.png",
          public_id: "comment-image",
          resource_type: "image",
        };
      },
      async delete(media) {
        deleted.push(media);
      },
      async cleanupFiles() {},
    },
    eventBus: { emit() {} },
    postService: {
      async assertCanViewPost(post) {
        return post;
      },
    },
  });

  await service.create({
    postId,
    userId: creatorId,
    text: "Nice",
    file: imageFile(),
  });

  assert.equal(state.created?.imagePublicId, "comment-image");
  assert.equal(state.created?.imageType, "image");

  await service.delete({ postId, commentId, userId: creatorId });

  assert.equal(deleted[0]?.publicId, "comment-image");
});

test("message uploads store metadata and delete-for-everyone removes the asset", async () => {
  const state = { created: null as Record<string, unknown> | null };
  const deleted: Array<Record<string, unknown>> = [];
  const senderId = objectId();
  const receiverId = objectId();
  const messageId = objectId();

  const service = createMessageService({
    messageRepository: {
      async create(data) {
        state.created = data;
        return { _id: messageId, ...data };
      },
      async findById() {
        return {
          _id: messageId,
          senderId,
          receiverId,
          media: "https://cdn.test/message.png",
          mediaPublicId: "message-image",
          mediaType: "image",
        };
      },
      async deleteForEveryone() {},
      async deleteForUser() {},
    },
    userService: {
      async getById() {
        return { _id: receiverId };
      },
      async getPreferences() {
        return { privacy: { messagePrivacy: "everyone" } };
      },
    },
    friendService: {},
    mediaService: {
      async upload() {
        return {
          secure_url: "https://cdn.test/message.png",
          public_id: "message-image",
          resource_type: "image",
        };
      },
      async delete(media) {
        deleted.push(media);
      },
      async cleanupFiles() {},
    },
    realtime: {
      emitNewMessage() {},
      emitMessageDeleted() {},
    },
  });

  await service.send({
    userId: senderId,
    receiverId,
    text: "",
    file: imageFile(),
  });

  assert.equal(state.created?.mediaPublicId, "message-image");
  assert.equal(state.created?.mediaType, "image");

  await service.deleteMessage({
    userId: senderId,
    messageId,
    scope: "everyone",
  });

  assert.equal(deleted[0]?.publicId, "message-image");
});

test("avatar replacement deletes the previous Cloudinary asset", async () => {
  const state = { updates: null as Record<string, unknown> | null };
  const deleted: Array<Record<string, unknown>> = [];
  const userId = objectId();

  const service = createProfileService({
    userRepository: {
      async findAvatarById() {
        return {
          imageUrl: "https://cdn.test/old-avatar.png",
          imagePublicId: "old-avatar",
        };
      },
      async updateProfile(_userId, data) {
        state.updates = data;
        return { _id: _userId, name: "User", ...data };
      },
    },
    postService: {},
    friendService: {},
    mediaService: {
      async upload() {
        return {
          secure_url: "https://cdn.test/new-avatar.png",
          public_id: "new-avatar",
          resource_type: "image",
        };
      },
      async delete(media) {
        deleted.push(media);
      },
      async cleanupFiles() {},
    },
  });

  await service.updateProfile({ userId, file: imageFile() });

  assert.equal(state.updates?.imagePublicId, "new-avatar");
  assert.equal(deleted[0]?.publicId, "old-avatar");
});

test("post upload failure removes Cloudinary assets uploaded before the error", async () => {
  const deleted: Array<Record<string, unknown>> = [];
  let uploadCount = 0;

  const service = createPostService({
    postRepository: {
      async create(data) {
        return { _id: objectId(), ...data };
      },
    },
    mediaService: {
      async upload() {
        uploadCount += 1;

        if (uploadCount === 2) {
          throw new Error("Cloudinary failed");
        }

        return {
          secure_url: "https://cdn.test/first.png",
          public_id: "first-image",
          resource_type: "image",
        };
      },
      async deleteMany(media) {
        deleted.push(...media);
      },
      async cleanupFiles() {},
    },
    commentRepository: {},
    friendService: {},
    eventBus: { emit() {} },
  });

  await assert.rejects(
    () =>
      service.createPost({
        userId: objectId(),
        content: "Two files",
        files: [
          imageFile(),
          imageFile({
            originalname: "clip.mp4",
            mimetype: "video/mp4",
            path: "/tmp/clip.mp4",
          }),
        ],
      }),
    /Cloudinary failed/,
  );

  assert.equal(deleted.length, 1);
  assert.equal(deleted[0]?.publicId, "first-image");
});

test("upload route rejects disallowed files with a 400 response", async () => {
  const { server, url } = await startUploadServer();

  try {
    const form = new FormData();

    form.append(
      "file",
      new Blob(["not an image"], { type: "application/pdf" }),
      "doc.pdf",
    );

    const response = await fetch(url, { method: "POST", body: form });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.message, /supported image and video/);
  } finally {
    await closeServer(server);
  }
});

test("upload route accepts an image and exposes it as req.file", async () => {
  const { server, url } = await startUploadServer();
  let uploadedFilename: string | null = null;

  try {
    const form = new FormData();

    form.append(
      "file",
      new Blob(["image bytes"], { type: "image/png" }),
      "photo.png",
    );

    const response = await fetch(url, { method: "POST", body: form });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.ok(body.filename);
    uploadedFilename = body.filename;
  } finally {
    await closeServer(server);

    if (uploadedFilename) {
      await fs
        .unlink(path.resolve("public/uploads", uploadedFilename))
        .catch(() => {});
    }
  }
});

test("error handler removes temp files tracked on the request", async () => {
  const filePath = path.resolve("public/uploads", `cleanup-${objectId()}.png`);
  const req = {
    tempUploadPaths: [filePath],
  } as unknown as ExpressRequest;
  const res = {
    headersSent: false,
    status() {
      return this;
    },
    json() {
      return this;
    },
  } as unknown as ExpressResponse;
  const next = (() => {}) as NextFunction;

  await fs.writeFile(filePath, "temporary");

  try {
    await errorHandler(new ValidationError("Invalid request"), req, res, next);
    await assert.rejects(() => fs.access(filePath));
  } finally {
    await fs.unlink(filePath).catch(() => {});
  }
});
