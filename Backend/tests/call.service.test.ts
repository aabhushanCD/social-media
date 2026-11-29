import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createCallRegistry } from "../src/modules/calls/call.registry.js";
import { createCallService } from "../src/modules/calls/call.service.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const createHarness = ({
  areFriends = true,
  history = [] as Array<Record<string, unknown>>,
} = {}) => {
  const events: Array<{ kind: string; event: string; payload: unknown }> = [];
  const updates: Array<{ callId: string; updates: Record<string, unknown> }> =
    [];

  const service = createCallService({
    callRegistry: createCallRegistry(),
    callRepository: {
      create: async () => ({}),
      update: async (callId: string, patch: Record<string, unknown>) => {
        updates.push({ callId, updates: patch });
        return {};
      },
      findBetweenUsers: async () => history,
    },
    userService: {
      getById: async (id: string) => ({
        _id: id,
        name: `User ${id.slice(-4)}`,
        imageUrl: "",
      }),
    },
    friendService: {
      areFriends: async () => areFriends,
    },
    realtime: {
      emitToUser: (userId: unknown, event: string, payload: unknown) => {
        events.push({ kind: String(userId), event, payload });
      },
      emitToUsers: (userIds: unknown[], event: string, payload: unknown) => {
        events.push({ kind: userIds.map(String).join(","), event, payload });
      },
    },
  });

  return { service, events, updates };
};

test("service runs the full lifecycle and emits ordered events", async () => {
  const { service, events, updates } = createHarness();
  const callerId = objectId();
  const receiverId = objectId();

  const call = await service.startCall({
    callerId,
    receiverId,
    type: "video",
  });

  await service.acceptCall({ userId: receiverId, callId: call.callId });
  await service.markConnected({ userId: callerId, callId: call.callId });
  await service.endCall({
    userId: callerId,
    callId: call.callId,
    reason: "ended",
  });

  assert.deepEqual(
    events.map((event) => event.event),
    [
      "call:ringing",
      "call:incoming",
      "call:accepted",
      "call:connected",
      "call:history",
      "call:ended",
    ],
  );

  assert.deepEqual(
    updates.map((entry) => entry.updates.status),
    ["connecting", "connected", "ended"],
  );
});

test("service rejects a non-friend call", async () => {
  const { service } = createHarness({ areFriends: false });

  await assert.rejects(
    () =>
      service.startCall({
        callerId: objectId(),
        receiverId: objectId(),
        type: "audio",
      }),
    /only call friends/,
  );
});

test("service rejects a second call while users are busy", async () => {
  const { service } = createHarness();
  const a = objectId();
  const b = objectId();
  const c = objectId();

  const first = await service.startCall({
    callerId: a,
    receiverId: b,
    type: "audio",
  });

  await assert.rejects(
    () =>
      service.startCall({
        callerId: b,
        receiverId: c,
        type: "audio",
      }),
    /already in a call/,
  );

  await service.endCall({ userId: a, callId: first.callId });
});

test("only the caller can send an offer and only the receiver can answer", async () => {
  const { service } = createHarness();
  const callerId = objectId();
  const receiverId = objectId();

  const call = await service.startCall({
    callerId,
    receiverId,
    type: "audio",
  });
  await service.acceptCall({ userId: receiverId, callId: call.callId });

  await assert.rejects(
    () =>
      service.relaySignal({
        userId: receiverId,
        callId: call.callId,
        kind: "offer",
        value: { type: "offer", sdp: "v=0" },
      }),
    /Only the caller/,
  );

  await assert.rejects(
    () =>
      service.relaySignal({
        userId: callerId,
        callId: call.callId,
        kind: "answer",
        value: { type: "answer", sdp: "v=0" },
      }),
    /Only the receiver/,
  );

  await service.endCall({ userId: callerId, callId: call.callId });
});

test("a user can cancel their active call even before the call id reaches the client", async () => {
  const { service, events } = createHarness();
  const callerId = objectId();
  const receiverId = objectId();

  await service.startCall({ callerId, receiverId, type: "audio" });

  const finished = await service.endCall({
    userId: callerId,
    reason: "cancelled",
  });

  assert.equal(finished?.status, "ended");
  assert.ok(
    events.some(
      (event) => event.event === "call:ended" && event.kind.includes(callerId),
    ),
  );
});

test("unauthorized participants cannot end a call", async () => {
  const { service } = createHarness();
  const callerId = objectId();
  const receiverId = objectId();
  const strangerId = objectId();

  const call = await service.startCall({
    callerId,
    receiverId,
    type: "audio",
  });

  await assert.rejects(
    () =>
      service.endCall({
        userId: strangerId,
        callId: call.callId,
      }),
    /not part of this call/,
  );

  await service.endCall({ userId: callerId, callId: call.callId });
});

test("finishing a call emits a call history summary", async () => {
  const { service, events } = createHarness();
  const callerId = objectId();
  const receiverId = objectId();

  const call = await service.startCall({
    callerId,
    receiverId,
    type: "audio",
  });

  await service.endCall({ userId: callerId, callId: call.callId });

  const historyEvent = events.find((event) => event.event === "call:history");
  const payload = historyEvent?.payload as
    | {
        callerId: string;
        receiverId: string;
        status: string;
        type: string;
      }
    | undefined;

  assert.ok(historyEvent);
  assert.equal(payload?.callerId, callerId);
  assert.equal(payload?.receiverId, receiverId);
  assert.equal(payload?.status, "ended");
  assert.equal(payload?.type, "audio");
});

test("conversation history validates the peer and returns the pair history", async () => {
  const history = [
    {
      callId: "call-1",
      callerId: objectId(),
      receiverId: objectId(),
      type: "audio",
      status: "ended",
    },
  ];
  const { service } = createHarness({ history });
  const userId = objectId();

  const calls = await service.getConversationHistory(userId, objectId());
  assert.deepEqual(calls, history);

  await assert.rejects(
    () => service.getConversationHistory(userId, "not-an-id"),
    /receiver id/,
  );
});
