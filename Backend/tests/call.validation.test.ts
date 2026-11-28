import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import {
  assertCallId,
  assertCallType,
  assertCandidate,
  assertReceiverId,
  assertSdp,
} from "../src/modules/calls/call.validation.js";

test("call validation accepts valid values", () => {
  assert.equal(assertCallId("call-1"), "call-1");
  assert.equal(assertCallType("audio"), "audio");
  assert.equal(assertCallType("video"), "video");
  const receiverId = new mongoose.Types.ObjectId().toString();
  assert.equal(assertReceiverId(receiverId), receiverId);
  assert.deepEqual(assertSdp({ type: "offer", sdp: "v=0" }), {
    type: "offer",
    sdp: "v=0",
  });
  assert.deepEqual(assertCandidate({ candidate: "candidate" }), {
    candidate: "candidate",
  });
});

test("call validation rejects invalid call id/type", () => {
  assert.throws(() => assertCallId(""), /Invalid call id/);
  assert.throws(() => assertCallType("screen"), /audio or video/);
  assert.throws(() => assertReceiverId("bad-id"), /Invalid receiver id/);
});

test("call validation rejects invalid SDP and candidate shapes", () => {
  assert.throws(() => assertSdp(null), /Invalid session description/);
  assert.throws(() => assertSdp("sdp"), /Invalid session description/);
  assert.throws(() => assertCandidate(null), /Invalid ICE candidate/);
  assert.throws(() => assertCandidate("candidate"), /Invalid ICE candidate/);
});
