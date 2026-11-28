import { ValidationError } from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";

const CALL_TYPES = ["audio", "video"];

export const assertCallId = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new ValidationError("Invalid call id");
  }

  return value;
};

export const assertCallType = (value: unknown) => {
  if (!CALL_TYPES.includes(String(value))) {
    throw new ValidationError("Call type must be audio or video");
  }

  return value as "audio" | "video";
};

export const assertReceiverId = (value: unknown) => {
  return assertObjectId(value, "receiver id");
};

export const assertSdp = (value: unknown) => {
  if (!value || typeof value !== "object") {
    throw new ValidationError("Invalid session description");
  }

  return value;
};

export const assertCandidate = (value: unknown) => {
  if (!value || typeof value !== "object") {
    throw new ValidationError("Invalid ICE candidate");
  }

  return value;
};
