import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

import { createAuthService } from "../src/modules/auth/auth.service.js";
import { createMessageService } from "../src/modules/messages/message.service.js";
import { registerNotificationSubscribers } from "../src/modules/notifications/notification.subscribers.js";
import { normalizePreferences } from "../src/modules/users/user.preferences.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createMessageHarness = ({
  messagePrivacy = "everyone",
  areFriends = false,
} = {}) => {
  const created: Array<Record<string, unknown>> = [];

  const service = createMessageService({
    messageRepository: {
      create: async (input: Record<string, unknown>) => {
        created.push(input);
        return input;
      },
    },
    userService: {
      getById: async (id: string) => ({ _id: id, name: "Receiver" }),
      getPreferences: async () =>
        normalizePreferences({ privacy: { messagePrivacy } }),
    },
    friendService: {
      areFriends: async () => areFriends,
    },
    mediaService: {
      upload: async () => ({ secure_url: "https://cdn.test/x" }),
    },
    realtime: { emitNewMessage: () => {} },
  });

  return { service, created };
};

test("message is rejected for a non-friend when the receiver is friends-only", async () => {
  const { service, created } = createMessageHarness({
    messagePrivacy: "friends",
    areFriends: false,
  });

  await assert.rejects(
    () =>
      service.send({
        userId: objectId(),
        receiverId: objectId(),
        text: "hello",
      }),
    /only accepts messages from friends/,
  );

  assert.equal(created.length, 0);
});

test("message is allowed for a friend under friends-only privacy", async () => {
  const { service, created } = createMessageHarness({
    messagePrivacy: "friends",
    areFriends: true,
  });

  await service.send({
    userId: objectId(),
    receiverId: objectId(),
    text: "hello",
  });

  assert.equal(created.length, 1);
});

test("notification preferences suppress disabled like notifications", async () => {
  const handlers = new Map<string, (event: unknown) => unknown>();
  const notifications: Array<Record<string, unknown>> = [];

  registerNotificationSubscribers({
    eventBus: {
      on: (event: string, handler: (event: unknown) => unknown) => {
        handlers.set(event, handler);
      },
      off: () => {},
    },
    notificationService: {
      notify: async (input: Record<string, unknown>) => {
        notifications.push(input);
      },
      deleteForPost: async () => {},
    },
    userService: {
      getPreferences: async () =>
        normalizePreferences({ notifications: { likes: false } }),
    },
  });

  await handlers.get("post.liked")?.({
    actorId: objectId(),
    post: { _id: objectId(), creatorId: objectId() },
  });

  assert.equal(notifications.length, 0);
});

test("notification preferences allow enabled comment notifications", async () => {
  const handlers = new Map<string, (event: unknown) => unknown>();
  const notifications: Array<Record<string, unknown>> = [];

  registerNotificationSubscribers({
    eventBus: {
      on: (event: string, handler: (event: unknown) => unknown) => {
        handlers.set(event, handler);
      },
      off: () => {},
    },
    notificationService: {
      notify: async (input: Record<string, unknown>) => {
        notifications.push(input);
      },
      deleteForPost: async () => {},
    },
    userService: {
      getPreferences: async () =>
        normalizePreferences({ notifications: { comments: true } }),
    },
  });

  await handlers.get("comment.created")?.({
    actorId: objectId(),
    post: { _id: objectId(), creatorId: objectId() },
    commentId: objectId(),
  });

  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].type, "comment");
});

const createAuthHarness = async () => {
  const password = "old-password";
  const hashed = await bcrypt.hash(password, 4);
  let savedPassword: string | null = null;

  const service = createAuthService({
    authRepository: {
      findByIdWithPassword: async () => ({
        _id: objectId(),
        password: hashed,
      }),
      updatePassword: async (_userId: string, next: string) => {
        savedPassword = next;
      },
    },
    authTokenRepository: {},
    authMailer: {},
  });

  return {
    service,
    password,
    getSavedPassword: () => savedPassword,
  };
};

test("changePassword rejects an incorrect current password", async () => {
  const { service } = await createAuthHarness();

  await assert.rejects(
    () =>
      service.changePassword({
        userId: objectId(),
        currentPassword: "wrong-password",
        newPassword: "new-password",
      }),
    /Current password is incorrect/,
  );
});

test("changePassword rejects a short or unchanged password", async () => {
  const { service, password } = await createAuthHarness();

  await assert.rejects(
    () =>
      service.changePassword({
        userId: objectId(),
        currentPassword: password,
        newPassword: "short",
      }),
    /at least 8 characters/,
  );

  await assert.rejects(
    () =>
      service.changePassword({
        userId: objectId(),
        currentPassword: password,
        newPassword: password,
      }),
    /must differ/,
  );
});

test("changePassword hashes and saves the new password", async () => {
  const { service, password, getSavedPassword } = await createAuthHarness();

  await service.changePassword({
    userId: objectId(),
    currentPassword: password,
    newPassword: "new-password",
  });

  const saved = getSavedPassword();
  assert.ok(saved);
  assert.notEqual(saved, "new-password");
  assert.equal(await bcrypt.compare("new-password", saved), true);
});
