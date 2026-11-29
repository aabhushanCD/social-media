import test from "node:test";
import assert from "node:assert/strict";

import {
  SYSTEM_DEFAULT_OUTPUT_ID,
  classifyAudioOutput,
  findOutputByKind,
  getAudioOutputs,
  getOutputLabel,
  nextSpeakerOutputId,
  sanitizeOutputId,
  supportsAudioOutputPicker,
  supportsAudioOutputSelection,
} from "../src/features/call/call.audio-output.js";

const output = (deviceId, label) => ({ deviceId, label, kind: "audiooutput" });

test("classifies speaker, earpiece, headset, and unknown outputs", () => {
  assert.equal(classifyAudioOutput(output("1", "Speaker")), "speaker");
  assert.equal(classifyAudioOutput(output("2", "Loudspeaker")), "speaker");
  assert.equal(classifyAudioOutput(output("3", "Earpiece")), "earpiece");
  assert.equal(classifyAudioOutput(output("4", "Phone receiver")), "earpiece");
  assert.equal(
    classifyAudioOutput(output("5", "Bluetooth headphones")),
    "headset",
  );
  assert.equal(classifyAudioOutput(output("6", "Headphones")), "headset");
  assert.equal(classifyAudioOutput(output("7", "Default")), "unknown");
  assert.equal(classifyAudioOutput({ label: "" }), "unknown");
});

test("filters only audiooutput devices", () => {
  const devices = [
    output("a", "Speaker"),
    { deviceId: "mic", label: "Microphone", kind: "audioinput" },
    { deviceId: "cam", label: "Camera", kind: "videoinput" },
  ];

  assert.deepEqual(getAudioOutputs(devices), [devices[0]]);
});

test("finds the first output of a kind", () => {
  const outputs = [
    output("1", "Headphones"),
    output("2", "Speaker"),
    output("3", "Earpiece"),
  ];

  assert.equal(findOutputByKind(outputs, "speaker").deviceId, "2");
  assert.equal(findOutputByKind(outputs, "earpiece").deviceId, "3");
  assert.equal(findOutputByKind(outputs, "headset").deviceId, "1");
  assert.equal(findOutputByKind(outputs, "unknown"), null);
});

test("toggles between speaker and earpiece when both exist", () => {
  const outputs = [
    output("speaker", "Speaker"),
    output("earpiece", "Earpiece"),
  ];

  assert.equal(
    nextSpeakerOutputId({
      outputs,
      selectedOutputId: SYSTEM_DEFAULT_OUTPUT_ID,
    }),
    "speaker",
  );
  assert.equal(
    nextSpeakerOutputId({ outputs, selectedOutputId: "speaker" }),
    "earpiece",
  );
  assert.equal(
    nextSpeakerOutputId({ outputs, selectedOutputId: "earpiece" }),
    "speaker",
  );
});

test("toggles between an available output and the system default", () => {
  assert.equal(
    nextSpeakerOutputId({
      outputs: [output("speaker", "Speaker")],
      selectedOutputId: SYSTEM_DEFAULT_OUTPUT_ID,
    }),
    "speaker",
  );
  assert.equal(
    nextSpeakerOutputId({
      outputs: [output("speaker", "Speaker")],
      selectedOutputId: "speaker",
    }),
    SYSTEM_DEFAULT_OUTPUT_ID,
  );
  assert.equal(
    nextSpeakerOutputId({
      outputs: [output("earpiece", "Earpiece")],
      selectedOutputId: SYSTEM_DEFAULT_OUTPUT_ID,
    }),
    "earpiece",
  );
});

test("returns null when no speaker or earpiece is exposed", () => {
  assert.equal(
    nextSpeakerOutputId({
      outputs: [output("headset", "Bluetooth headphones")],
      selectedOutputId: SYSTEM_DEFAULT_OUTPUT_ID,
    }),
    null,
  );
});

test("labels unnamed outputs with a position", () => {
  assert.equal(getOutputLabel(output("1", "Speaker"), 0), "Speaker");
  assert.equal(getOutputLabel(output("2", ""), 1), "Audio output 2");
});

test("detects sink selection and picker support", () => {
  const sinkElement = { prototype: { setSinkId() {} } };
  const noSinkElement = { prototype: {} };
  const picker = { selectAudioOutput() {} };

  assert.equal(supportsAudioOutputSelection(sinkElement), true);
  assert.equal(supportsAudioOutputSelection(noSinkElement), false);
  assert.equal(supportsAudioOutputSelection(undefined), false);
  assert.equal(supportsAudioOutputPicker(picker), true);
  assert.equal(supportsAudioOutputPicker({}), false);
  assert.equal(supportsAudioOutputPicker(undefined), false);
});

test("sanitizes stored output ids", () => {
  assert.equal(sanitizeOutputId("speaker-1"), "speaker-1");
  assert.equal(sanitizeOutputId(null), "");
  assert.equal(sanitizeOutputId(undefined), "");
  assert.equal(sanitizeOutputId(12), "");
});
