import test from "node:test";
import assert from "node:assert/strict";

import {
  appendTimelineItem,
  buildTimeline,
  formatCallDuration,
  getCallHistoryLabel,
  getMessagePreview,
  removeMessageFromTimeline,
  replaceCallsInTimeline,
  toMessageItem,
} from "../src/features/message/message.timeline.js";

const message = (id, createdAt) => ({
  _id: id,
  senderId: "user-a",
  receiverId: "user-b",
  text: `message ${id}`,
  createdAt,
});

const call = (callId, createdAt, overrides = {}) => ({
  callId,
  callerId: "user-a",
  receiverId: "user-b",
  type: "audio",
  status: "ended",
  durationSeconds: 133,
  startedAt: createdAt,
  ...overrides,
});

test("builds a chronological timeline from messages and calls", () => {
  const timeline = buildTimeline(
    [message("m2", "2026-11-29T10:02:00.000Z")],
    [call("c1", "2026-11-29T10:01:00.000Z")],
  );

  assert.deepEqual(
    timeline.map((item) => item.kind),
    ["call", "message"],
  );
  assert.equal(timeline[0].id, "call-c1");
  assert.equal(timeline[1].id, "m2");
});

test("sorts items with the same timestamp by id", () => {
  const timeline = buildTimeline(
    [message("b", "2026-11-29T10:00:00.000Z")],
    [call("a", "2026-11-29T10:00:00.000Z")],
  );

  assert.deepEqual(
    timeline.map((item) => item.id),
    ["b", "call-a"],
  );
});

test("appends new items and ignores duplicates", () => {
  const first = toMessageItem(message("m1", "2026-11-29T10:00:00.000Z"));
  const second = toMessageItem(message("m2", "2026-11-29T10:01:00.000Z"));

  const timeline = appendTimelineItem([first], second);
  const duplicate = appendTimelineItem(timeline, second);

  assert.equal(timeline.length, 2);
  assert.equal(duplicate, timeline);
});

test("removes only the matching message", () => {
  const timeline = buildTimeline(
    [
      message("m1", "2026-11-29T10:00:00.000Z"),
      message("m2", "2026-11-29T10:01:00.000Z"),
    ],
    [call("c1", "2026-11-29T10:02:00.000Z")],
  );

  const next = removeMessageFromTimeline(timeline, "m1");

  assert.deepEqual(
    next.map((item) => item.id),
    ["m2", "call-c1"],
  );
});

test("replaces calls without dropping messages", () => {
  const timeline = buildTimeline(
    [message("m1", "2026-11-29T10:00:00.000Z")],
    [call("old", "2026-11-29T10:01:00.000Z")],
  );

  const next = replaceCallsInTimeline(timeline, [
    call("new", "2026-11-29T10:02:00.000Z"),
  ]);

  assert.deepEqual(
    next.map((item) => item.id),
    ["m1", "call-new"],
  );
});

test("formats call durations", () => {
  assert.equal(formatCallDuration(0), "0s");
  assert.equal(formatCallDuration(45), "45s");
  assert.equal(formatCallDuration(60), "1m");
  assert.equal(formatCallDuration(133), "2m 13s");
  assert.equal(formatCallDuration(3660), "1h 1m");
});

test("labels outgoing and incoming completed calls", () => {
  const completed = call("c1", "2026-11-29T10:00:00.000Z");

  assert.equal(
    getCallHistoryLabel(completed, "user-a"),
    "Outgoing audio call · 2m 13s",
  );
  assert.equal(
    getCallHistoryLabel(completed, "user-b"),
    "Incoming audio call · 2m 13s",
  );
});

test("labels missed, rejected, and failed calls by direction", () => {
  const missed = call("c1", "2026-11-29T10:00:00.000Z", {
    status: "missed",
    durationSeconds: 0,
  });
  const rejected = call("c2", "2026-11-29T10:00:00.000Z", {
    status: "rejected",
  });
  const failed = call("c3", "2026-11-29T10:00:00.000Z", {
    status: "failed",
  });

  assert.equal(getCallHistoryLabel(missed, "user-a"), "No answer · audio call");
  assert.equal(getCallHistoryLabel(missed, "user-b"), "Missed audio call");
  assert.equal(getCallHistoryLabel(rejected, "user-a"), "Audio call declined");
  assert.equal(
    getCallHistoryLabel(rejected, "user-b"),
    "You declined the audio call",
  );
  assert.equal(getCallHistoryLabel(failed, "user-a"), "Audio call failed");
});

test("labels video calls", () => {
  const video = call("c1", "2026-11-29T10:00:00.000Z", {
    type: "video",
    status: "ended",
    durationSeconds: 45,
  });

  assert.equal(
    getCallHistoryLabel(video, "user-a"),
    "Outgoing video call · 45s",
  );
});

test("builds latest-message previews", () => {
  assert.equal(
    getMessagePreview(null, "user-a", "Aabhashan"),
    "Say hi to Aabhashan 👋",
  );
  assert.equal(
    getMessagePreview(
      { senderId: "user-b", text: "Hello there", media: null },
      "user-a",
      "Aabhashan",
    ),
    "Hello there",
  );
  assert.equal(
    getMessagePreview(
      { senderId: "user-a", text: "My reply", media: null },
      "user-a",
      "Aabhashan",
    ),
    "You: My reply",
  );
  assert.equal(
    getMessagePreview(
      { senderId: "user-a", text: "", media: "https://cdn.test/x.jpg" },
      "user-a",
      "Aabhashan",
    ),
    "You sent a photo",
  );
  assert.equal(
    getMessagePreview(
      { senderId: "user-b", text: "", media: "https://cdn.test/x.jpg" },
      "user-a",
      "Aabhashan",
    ),
    "Sent a photo",
  );
});
