export const SYSTEM_DEFAULT_OUTPUT_ID = "";

const SPEAKER_PATTERN = /\b(speaker|loudspeaker|speakerphone)\b/i;
const EARPIECE_PATTERN = /\b(earpiece|receiver|handset|phone)\b/i;
const HEADSET_PATTERN =
  /\b(headset|headphone|headphones|bluetooth|airpods?|buds|wired)\b/i;

export const sanitizeOutputId = (value) =>
  typeof value === "string" ? value : SYSTEM_DEFAULT_OUTPUT_ID;

export const supportsAudioOutputSelection = (
  mediaElement = globalThis.HTMLMediaElement,
) =>
  Boolean(
    mediaElement?.prototype &&
    typeof mediaElement.prototype.setSinkId === "function",
  );

export const supportsAudioOutputPicker = (
  mediaDevices = globalThis.navigator?.mediaDevices,
) => typeof mediaDevices?.selectAudioOutput === "function";

export const getAudioOutputs = (devices = []) =>
  devices.filter((device) => device?.kind === "audiooutput");

export const classifyAudioOutput = (device) => {
  const label = String(device?.label ?? "").trim();

  if (!label) {
    return "unknown";
  }

  if (SPEAKER_PATTERN.test(label)) {
    return "speaker";
  }

  if (EARPIECE_PATTERN.test(label)) {
    return "earpiece";
  }

  if (HEADSET_PATTERN.test(label)) {
    return "headset";
  }

  return "unknown";
};

export const findOutputByKind = (outputs = [], kind) =>
  outputs.find((device) => classifyAudioOutput(device) === kind) ?? null;

export const getOutputLabel = (device, index = 0) => {
  const label = String(device?.label ?? "").trim();
  return label || `Audio output ${index + 1}`;
};

export const nextSpeakerOutputId = ({
  outputs = [],
  selectedOutputId = SYSTEM_DEFAULT_OUTPUT_ID,
} = {}) => {
  const speaker = findOutputByKind(outputs, "speaker");
  const earpiece = findOutputByKind(outputs, "earpiece");

  if (speaker && earpiece) {
    return selectedOutputId === speaker.deviceId
      ? earpiece.deviceId
      : speaker.deviceId;
  }

  if (speaker) {
    return selectedOutputId === speaker.deviceId
      ? SYSTEM_DEFAULT_OUTPUT_ID
      : speaker.deviceId;
  }

  if (earpiece) {
    return selectedOutputId === earpiece.deviceId
      ? SYSTEM_DEFAULT_OUTPUT_ID
      : earpiece.deviceId;
  }

  return null;
};
