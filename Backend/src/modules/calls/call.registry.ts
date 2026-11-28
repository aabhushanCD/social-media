import { randomUUID } from "node:crypto";
import { ConflictError } from "../../shared/errors/app-error.js";
import type { CallSession, CallType } from "./call.types.js";

export const createCallRegistry = () => {
  const calls = new Map<string, CallSession>();
  const userCalls = new Map<string, string>();

  return {
    create({
      callerId,
      receiverId,
      type,
    }: {
      callerId: string;
      receiverId: string;
      type: CallType;
    }) {
      if (userCalls.has(callerId) || userCalls.has(receiverId)) {
        throw new ConflictError("One of the users is already in a call");
      }

      const call: CallSession = {
        callId: randomUUID(),
        callerId: String(callerId),
        receiverId: String(receiverId),
        type,
        status: "ringing",
        startedAt: Date.now(),
      };

      calls.set(call.callId, call);
      userCalls.set(call.callerId, call.callId);
      userCalls.set(call.receiverId, call.callId);

      return call;
    },

    get(callId: string) {
      return calls.get(callId) ?? null;
    },

    getByUser(userId: string) {
      const callId = userCalls.get(String(userId));
      return callId ? (calls.get(callId) ?? null) : null;
    },

    markConnecting(callId: string) {
      const call = calls.get(callId);
      if (call) {
        call.status = "connecting";
      }
      return call ?? null;
    },

    markConnected(callId: string) {
      const call = calls.get(callId);
      if (call) {
        call.status = "connected";
        call.answeredAt = call.answeredAt ?? Date.now();
      }
      return call ?? null;
    },

    finish(callId: string, status: CallSession["status"]) {
      const call = calls.get(callId);
      if (!call) {
        return null;
      }

      call.status = status;
      calls.delete(callId);
      userCalls.delete(call.callerId);
      userCalls.delete(call.receiverId);

      return call;
    },

    isBusy(userId: string) {
      return userCalls.has(String(userId));
    },
  };
};

export type CallRegistry = ReturnType<typeof createCallRegistry>;
