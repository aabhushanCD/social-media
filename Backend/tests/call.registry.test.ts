import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { createCallRegistry } from "../src/modules/calls/call.registry.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

test("registry reserves both users and rejects a second call", () => {
  const registry = createCallRegistry();
  const a = objectId();
  const b = objectId();
  const c = objectId();

  const call = registry.create({
    callerId: a,
    receiverId: b,
    type: "audio",
  });

  assert.equal(call.status, "ringing");
  assert.equal(registry.isBusy(a), true);
  assert.equal(registry.isBusy(b), true);

  assert.throws(
    () =>
      registry.create({
        callerId: b,
        receiverId: c,
        type: "video",
      }),
    /already in a call/,
  );
});

test("registry releases both users when a call finishes", () => {
  const registry = createCallRegistry();
  const a = objectId();
  const b = objectId();

  const call = registry.create({
    callerId: a,
    receiverId: b,
    type: "video",
  });

  registry.markConnecting(call.callId);
  registry.markConnected(call.callId);

  assert.equal(registry.get(call.callId)?.status, "connected");
  assert.ok(registry.get(call.callId)?.answeredAt);

  registry.finish(call.callId, "ended");

  assert.equal(registry.isBusy(a), false);
  assert.equal(registry.isBusy(b), false);
  assert.equal(registry.get(call.callId), null);
});
