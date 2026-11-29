import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createMessageService } from "../src/modules/messages/message.service.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createHarness = ({
  message = null,
  latestConversations = [],
}: {
  message?: Record<string, unknown> | null;
  latestConversations?: Array<Record<string, unknown>>;
} = {}) => {
  const repositoryCalls: {
    deleteForUser: Array<{ messageId: string; userId: string }>;
    deleteForEveryone: Array<{ messageId: string; userId: string }>;
  } = {
    deleteForUser: [],
    deleteForEveryone: [],
  };
  const events: Array<Record<string, unknown>> = [];

  const service = createMessageService({
    messageRepository: {
      findById: async () => message,
      findLatestForUser: async () => latestConversations,
      deleteForUser: async (messageId, userId) => {
        repositoryCalls.deleteForUser.push({ messageId, userId });
      },
      deleteForEveryone: async (messageId, userId) => {
        repositoryCalls.deleteForEveryone.push({ messageId, userId });
      },
    },
    userService: {},
    friendService: {},
    mediaService: {},
    realtime: {
      emitMessageDeleted: (payload) => {
        events.push(payload);
      },
    },
  });

  return { service, repositoryCalls, events };
};

const buildMessage = ({
  senderId,
  receiverId,
}: {
  senderId: string;
  receiverId: string;
}) => ({
  _id: objectId(),
  senderId,
  receiverId,
  text: "hello",
});

test("sender can delete a message for themselves", async () => {
  const senderId = objectId();
  const receiverId = objectId();
  const message = buildMessage({ senderId, receiverId });
  const { service, repositoryCalls, events } = createHarness({ message });

  const result = await service.deleteMessage({
    userId: senderId,
    messageId: String(message._id),
    scope: "me",
  });

  assert.equal(repositoryCalls.deleteForUser.length, 1);
  assert.equal(repositoryCalls.deleteForEveryone.length, 0);
  assert.equal(events[0].scope, "me");
  assert.equal(events[0].deletedBy, senderId);
  assert.equal(result.messageId, String(message._id));
  assert.equal(result.scope, "me");
});

test("receiver can delete a message for themselves", async () => {
  const senderId = objectId();
  const receiverId = objectId();
  const message = buildMessage({ senderId, receiverId });
  const { service, repositoryCalls } = createHarness({ message });

  await service.deleteMessage({
    userId: receiverId,
    messageId: String(message._id),
    scope: "me",
  });

  assert.equal(repositoryCalls.deleteForUser.length, 1);
  assert.equal(repositoryCalls.deleteForUser[0].userId, receiverId);
});

test("receiver cannot delete a message for everyone", async () => {
  const senderId = objectId();
  const receiverId = objectId();
  const message = buildMessage({ senderId, receiverId });
  const { service, repositoryCalls, events } = createHarness({ message });

  await assert.rejects(
    () =>
      service.deleteMessage({
        userId: receiverId,
        messageId: String(message._id),
        scope: "everyone",
      }),
    /Only the sender/,
  );

  assert.equal(repositoryCalls.deleteForEveryone.length, 0);
  assert.equal(events.length, 0);
});

test("sender can delete a message for everyone", async () => {
  const senderId = objectId();
  const receiverId = objectId();
  const message = buildMessage({ senderId, receiverId });
  const { service, repositoryCalls, events } = createHarness({ message });

  await service.deleteMessage({
    userId: senderId,
    messageId: String(message._id),
    scope: "everyone",
  });

  assert.equal(repositoryCalls.deleteForEveryone.length, 1);
  assert.equal(repositoryCalls.deleteForUser.length, 0);
  assert.equal(events[0].scope, "everyone");
  assert.equal(events[0].senderId, senderId);
  assert.equal(events[0].receiverId, receiverId);
});

test("rejects an invalid delete scope", async () => {
  const message = buildMessage({
    senderId: objectId(),
    receiverId: objectId(),
  });
  const { service } = createHarness({ message });

  await assert.rejects(
    () =>
      service.deleteMessage({
        userId: String(message.senderId),
        messageId: String(message._id),
        // @ts-expect-error testing invalid runtime input
        scope: "everybody",
      }),
    /Delete scope/,
  );
});

test("rejects a missing message", async () => {
  const { service } = createHarness({ message: null });

  await assert.rejects(
    () =>
      service.deleteMessage({
        userId: objectId(),
        messageId: objectId(),
        scope: "me",
      }),
    /Message not found/,
  );
});

test("rejects a user who is not part of the conversation", async () => {
  const message = buildMessage({
    senderId: objectId(),
    receiverId: objectId(),
  });
  const { service, repositoryCalls, events } = createHarness({ message });

  await assert.rejects(
    () =>
      service.deleteMessage({
        userId: objectId(),
        messageId: String(message._id),
        scope: "me",
      }),
    /Message not found/,
  );

  assert.equal(repositoryCalls.deleteForUser.length, 0);
  assert.equal(events.length, 0);
});

test("maps latest conversation previews", async () => {
  const userId = objectId();
  const peerId = objectId();
  const lastMessage = {
    _id: objectId(),
    senderId: userId,
    receiverId: peerId,
    text: "latest hello",
    media: null,
    createdAt: new Date("2026-11-29T12:00:00.000Z"),
  };
  const { service } = createHarness({
    latestConversations: [{ _id: peerId, lastMessage }],
  });

  const previews = await service.getConversationPreviews(userId);

  assert.equal(previews.length, 1);
  assert.equal(previews[0].peerId, peerId);
  assert.equal(previews[0].lastMessage.text, "latest hello");
  assert.equal(previews[0].lastMessage.media, null);
});
