import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createPostService } from "../src/modules/posts/post.service.js";
import {
  buildPostVisibilityFilter,
  type PostVisibility,
} from "../src/modules/posts/post.policy.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

type TestPost = {
  _id: string;
  creatorId: string;
  content: string;
  visibility: string;
  media: unknown[];
  likes: string[];
  comments: unknown[];
  save: () => Promise<void>;
};

type HarnessOptions = {
  post?: TestPost | null;
  friendIds?: string[];
  areFriends?: boolean;
};

const makePost = (overrides: Partial<TestPost> = {}): TestPost => ({
  _id: objectId(),
  creatorId: objectId(),
  content: "A post",
  visibility: "public",
  media: [],
  likes: [],
  comments: [],
  save: async () => {},
  ...overrides,
});

const createHarness = ({
  post = null,
  friendIds = [],
  areFriends = false,
}: HarnessOptions = {}) => {
  const calls: {
    created: Record<string, unknown> | null;
    countFilter: unknown;
    feedArgs: { filter?: unknown } | null;
    profileArgs: { creatorId: string; filter: unknown } | null;
    searchArgs: { text: string; filter: unknown } | null;
    likeArgs: { postId: string; userId: string } | null;
    friendLookups: number;
  } = {
    created: null,
    countFilter: null,
    feedArgs: null,
    profileArgs: null,
    searchArgs: null,
    likeArgs: null,
    friendLookups: 0,
  };

  const postRepository = {
    async create(data) {
      calls.created = data;
      return { _id: objectId(), ...data };
    },
    async countVisible(filter) {
      calls.countFilter = filter;
      return 1;
    },
    async findFeed(args) {
      calls.feedArgs = args;
      return [makePost()];
    },
    async findById() {
      return post;
    },
    async findPopulatedById() {
      return post;
    },
    async findByCreatorLean(creatorId, filter) {
      calls.profileArgs = { creatorId, filter };
      return [post].filter(Boolean);
    },
    async search(text, filter) {
      calls.searchArgs = { text, filter };
      return [post].filter(Boolean);
    },
    async setLike(postId, userId) {
      calls.likeArgs = { postId, userId };
      return { likes: [userId] };
    },
    async findLikes() {
      return { total: 0, users: [] };
    },
    async deleteById() {},
  };

  const friendService = {
    async listFriendIds() {
      calls.friendLookups += 1;
      return friendIds;
    },
    async areFriends() {
      return areFriends;
    },
  };

  const service = createPostService({
    postRepository,
    commentRepository: { deleteManyByIds: async () => {} },
    mediaService: {
      upload: async () => ({
        resource_type: "image",
        secure_url: "https://cdn.test/image.jpg",
        public_id: "image",
      }),
      deleteMany: async () => {},
    },
    eventBus: { emit: () => {} },
    friendService,
  });

  return { service, calls };
};

test("createPost defaults visibility to public", async () => {
  const { service, calls } = createHarness();

  await service.createPost({ userId: objectId(), content: "Hello" });

  assert.equal(calls.created?.visibility, "public");
});

test("createPost rejects an invalid visibility", async () => {
  const { service } = createHarness();

  await assert.rejects(
    () =>
      service.createPost({
        userId: objectId(),
        content: "Hello",
        visibility: "everyone" as unknown as PostVisibility,
      }),
    /Invalid post visibility/,
  );
});

test("getFeed uses the viewer's friend IDs for count and fetch", async () => {
  const viewerId = objectId();
  const friendId = objectId();
  const { service, calls } = createHarness({ friendIds: [friendId] });

  const result = await service.getFeed({ userId: viewerId, page: 1, limit: 3 });
  const expectedFilter = buildPostVisibilityFilter({
    viewerId,
    friendIds: [friendId],
  });

  assert.deepEqual(calls.countFilter, expectedFilter);
  assert.deepEqual(calls.feedArgs?.filter, expectedFilter);
  assert.equal(result.userId, viewerId);
  assert.equal(result.hasMore, false);
});

test("getSinglePost hides onlyMe posts from non-authors", async () => {
  const authorId = objectId();
  const post = makePost({ creatorId: authorId, visibility: "onlyMe" });
  const { service } = createHarness({ post, areFriends: true });

  await assert.rejects(
    () => service.getSinglePost(post._id, objectId()),
    /Post not found/,
  );
  assert.equal(await service.getSinglePost(post._id, authorId), post);
});

test("getSinglePost allows accepted friends to see friends posts", async () => {
  const post = makePost({ creatorId: objectId(), visibility: "friends" });

  const friendHarness = createHarness({ post, areFriends: true });
  assert.equal(
    await friendHarness.service.getSinglePost(post._id, objectId()),
    post,
  );

  const strangerHarness = createHarness({ post, areFriends: false });
  await assert.rejects(
    () => strangerHarness.service.getSinglePost(post._id, objectId()),
    /Post not found/,
  );
});

test("updatePost lets the owner change visibility and rejects non-owners", async () => {
  const authorId = objectId();
  const post = makePost({ creatorId: authorId, visibility: "public" });
  const { service } = createHarness({ post });

  await service.updatePost({
    postId: post._id,
    userId: authorId,
    visibility: "friends",
  });
  assert.equal(post.visibility, "friends");

  await assert.rejects(
    () =>
      service.updatePost({
        postId: post._id,
        userId: objectId(),
        visibility: "onlyMe",
      }),
    /not authorized/,
  );

  await assert.rejects(
    () =>
      service.updatePost({
        postId: post._id,
        userId: authorId,
        visibility: "everyone" as unknown as PostVisibility,
      }),
    /Invalid post visibility/,
  );
});

test("toggleLike rejects a hidden post", async () => {
  const post = makePost({ creatorId: objectId(), visibility: "onlyMe" });
  const { service, calls } = createHarness({ post, areFriends: false });

  await assert.rejects(
    () => service.toggleLike({ postId: post._id, userId: objectId() }),
    /Post not found/,
  );
  assert.equal(calls.likeArgs, null);
});
