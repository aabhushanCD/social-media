import test from "node:test";
import assert from "node:assert/strict";

import { createNotificationRepository } from "../src/modules/notifications/notification.repository.js";
import { createNotificationService } from "../src/modules/notifications/notification.service.js";

test("markAllRead updates unread and legacy notifications without isRead", async () => {
  const calls: Array<{ filter: unknown; update: unknown }> = [];
  const repository = createNotificationRepository({
    NotificationModel: {
      updateMany: async (filter, update) => {
        calls.push({ filter, update });
        return { modifiedCount: 2 };
      },
    },
  });

  const result = await repository.markAllRead("receiver-1");

  assert.deepEqual(calls, [
    {
      filter: { receiverId: "receiver-1", isRead: { $ne: true } },
      update: { $set: { isRead: true } },
    },
  ]);
  assert.equal(result.modifiedCount, 2);
});

test("markAllRead returns the repository modified count", async () => {
  let receivedReceiverId = "";

  const service = createNotificationService({
    notificationRepository: {
      markAllRead: async (receiverId) => {
        receivedReceiverId = receiverId;
        return { modifiedCount: 4 };
      },
    },
    realtime: {},
  });

  const result = await service.markAllRead("receiver-1");

  assert.equal(receivedReceiverId, "receiver-1");
  assert.deepEqual(result, { modifiedCount: 4 });
});

test("markAllRead defaults a missing modified count to zero", async () => {
  const service = createNotificationService({
    notificationRepository: {
      markAllRead: async () => ({}),
    },
    realtime: {},
  });

  const result = await service.markAllRead("receiver-1");

  assert.deepEqual(result, { modifiedCount: 0 });
});
