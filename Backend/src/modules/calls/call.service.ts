import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import type { CallStatus, StartCallInput } from "./call.types.js";
import {
  assertCallId,
  assertCallType,
  assertCandidate,
  assertReceiverId,
  assertSdp,
} from "./call.validation.js";

const readTimeout = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getRingTimeout = () =>
  readTimeout(process.env.CALL_RING_TIMEOUT_MS, 35000);
const getConnectTimeout = () =>
  readTimeout(process.env.CALL_CONNECT_TIMEOUT_MS, 25000);

const toUserSummary = (user) => ({
  _id: user?._id,
  name: user?.name,
  imageUrl: user?.imageUrl,
});

export const createCallService = ({
  callRegistry,
  callRepository,
  userService,
  friendService,
  realtime,
}) => {
  const timers = new Map<string, NodeJS.Timeout>();

  const clearTimer = (callId: string) => {
    const timer = timers.get(callId);
    if (timer) {
      clearTimeout(timer);
      timers.delete(callId);
    }
  };

  const scheduleTimeout = (
    callId: string,
    delay: number,
    handler: () => Promise<unknown>,
  ) => {
    clearTimer(callId);
    const timer = setTimeout(() => {
      timers.delete(callId);
      handler().catch((error) => {
        console.error("Call timeout handler failed:", error);
      });
    }, delay);
    timers.set(callId, timer);
  };

  const persist = async (callId: string, updates: Record<string, unknown>) => {
    try {
      await callRepository.update(callId, updates);
    } catch (error) {
      console.error("Failed to persist call update:", error);
    }
  };

  const finishCall = async (
    callId: string,
    status: CallStatus,
    {
      endedBy = null,
      reason,
    }: { endedBy?: string | null; reason?: string } = {},
  ) => {
    const call = callRegistry.get(callId);
    if (!call) {
      return null;
    }

    clearTimer(callId);
    const finished = callRegistry.finish(callId, status);
    const now = Date.now();
    const durationSeconds = finished?.answeredAt
      ? Math.max(0, Math.round((now - finished.answeredAt) / 1000))
      : 0;

    await persist(callId, {
      status,
      endedAt: new Date(now),
      endedBy,
      reason,
      durationSeconds,
    });

    if (finished) {
      realtime.emitToUsers(
        [finished.callerId, finished.receiverId],
        "call:history",
        {
          callId,
          callerId: finished.callerId,
          receiverId: finished.receiverId,
          type: finished.type,
          status,
          startedAt: new Date(finished.startedAt).toISOString(),
          endedAt: new Date(now).toISOString(),
          durationSeconds,
        },
      );
    }

    return finished;
  };

  const service = {
    async startCall({ callerId, receiverId, type }: StartCallInput) {
      const targetId = assertReceiverId(receiverId);
      const callType = assertCallType(type);

      if (String(callerId) === String(targetId)) {
        throw new ValidationError("You cannot call yourself");
      }

      const [caller, receiver] = await Promise.all([
        userService.getById(callerId),
        userService.getById(targetId),
      ]);

      if (!caller) {
        throw new NotFoundError("Caller not found");
      }

      if (!receiver) {
        throw new NotFoundError("User not found");
      }

      const areFriends = await friendService.areFriends(callerId, targetId);
      if (!areFriends) {
        throw new ForbiddenError("You can only call friends");
      }

      const call = callRegistry.create({
        callerId,
        receiverId: targetId,
        type: callType,
      });

      try {
        await callRepository.create({
          callId: call.callId,
          callerId,
          receiverId: targetId,
          type: callType,
          status: "ringing",
          startedAt: new Date(call.startedAt),
        });
      } catch (error) {
        callRegistry.finish(call.callId, "failed");
        throw error;
      }

      scheduleTimeout(call.callId, getRingTimeout(), () =>
        service.handleRingingTimeout(call.callId),
      );

      realtime.emitToUser(callerId, "call:ringing", {
        callId: call.callId,
        type: callType,
        receiver: toUserSummary(receiver),
        startedAt: call.startedAt,
      });

      realtime.emitToUser(targetId, "call:incoming", {
        callId: call.callId,
        type: callType,
        caller: toUserSummary(caller),
        startedAt: call.startedAt,
      });

      return call;
    },

    async acceptCall({ userId, callId }) {
      const id = assertCallId(callId);
      const call = callRegistry.get(id);

      if (!call) {
        throw new NotFoundError("Call not found or already ended");
      }

      if (call.receiverId !== String(userId)) {
        throw new ForbiddenError("You are not the receiver of this call");
      }

      if (call.status !== "ringing") {
        throw new ConflictError("Call is no longer ringing");
      }

      clearTimer(id);
      callRegistry.markConnecting(id);
      await persist(id, { status: "connecting" });

      scheduleTimeout(id, getConnectTimeout(), () =>
        service.handleConnectTimeout(id),
      );

      realtime.emitToUser(call.callerId, "call:accepted", { callId: id });

      return call;
    },

    async rejectCall({ userId, callId }) {
      const id = assertCallId(callId);
      const call = callRegistry.get(id);

      if (!call) {
        return null;
      }

      if (call.receiverId !== String(userId)) {
        throw new ForbiddenError("You are not the receiver of this call");
      }

      if (call.status !== "ringing") {
        throw new ConflictError("Call is no longer ringing");
      }

      const finished = await finishCall(id, "rejected", {
        endedBy: String(userId),
        reason: "rejected",
      });

      realtime.emitToUser(call.callerId, "call:rejected", { callId: id });

      return finished;
    },

    async endCall({
      userId,
      callId,
      reason = "ended",
    }: {
      userId: string;
      callId?: string;
      reason?: string;
    }) {
      const call = callId
        ? callRegistry.get(assertCallId(callId))
        : callRegistry.getByUser(String(userId));

      if (!call) {
        return null;
      }

      if (
        call.callerId !== String(userId) &&
        call.receiverId !== String(userId)
      ) {
        throw new ForbiddenError("You are not part of this call");
      }

      const id = call.callId;
      const finished = await finishCall(id, "ended", {
        endedBy: String(userId),
        reason,
      });

      realtime.emitToUsers([call.callerId, call.receiverId], "call:ended", {
        callId: id,
        reason,
        endedBy: String(userId),
      });

      return finished;
    },

    async markConnected({ userId, callId }) {
      const id = assertCallId(callId);
      const call = callRegistry.get(id);

      if (!call) {
        throw new NotFoundError("Call not found or already ended");
      }

      if (
        call.callerId !== String(userId) &&
        call.receiverId !== String(userId)
      ) {
        throw new ForbiddenError("You are not part of this call");
      }

      if (call.status !== "connecting" && call.status !== "connected") {
        throw new ConflictError("Call is not connecting");
      }

      clearTimer(id);
      callRegistry.markConnected(id);
      await persist(id, {
        status: "connected",
        answeredAt: new Date(call.answeredAt ?? Date.now()),
      });

      realtime.emitToUsers([call.callerId, call.receiverId], "call:connected", {
        callId: id,
      });

      return call;
    },

    async relaySignal({ userId, callId, kind, value }) {
      const id = assertCallId(callId);
      const call = callRegistry.get(id);

      if (!call) {
        throw new NotFoundError("Call not found or already ended");
      }

      if (
        call.callerId !== String(userId) &&
        call.receiverId !== String(userId)
      ) {
        throw new ForbiddenError("You are not part of this call");
      }

      if (call.status !== "connecting" && call.status !== "connected") {
        throw new ConflictError("Call is not ready for media negotiation");
      }

      if (kind === "offer" && call.callerId !== String(userId)) {
        throw new ForbiddenError("Only the caller can create an offer");
      }

      if (kind === "answer" && call.receiverId !== String(userId)) {
        throw new ForbiddenError("Only the receiver can create an answer");
      }

      const payload =
        kind === "ice" ? { candidate: value } : { sdp: assertSdp(value) };

      if (kind === "ice") {
        assertCandidate(value);
      }

      const targetId =
        call.callerId === String(userId) ? call.receiverId : call.callerId;

      realtime.emitToUser(targetId, `webrtc:${kind}`, {
        callId: id,
        from: String(userId),
        ...payload,
      });

      return call;
    },

    async handleRingingTimeout(callId: string) {
      const call = callRegistry.get(callId);
      if (!call) {
        return;
      }

      await finishCall(callId, "missed", { reason: "no-answer" });
      realtime.emitToUsers([call.callerId, call.receiverId], "call:missed", {
        callId,
        reason: "no-answer",
      });
    },

    async handleConnectTimeout(callId: string) {
      const call = callRegistry.get(callId);
      if (!call) {
        return;
      }

      await finishCall(callId, "failed", { reason: "connection-timeout" });
      realtime.emitToUsers([call.callerId, call.receiverId], "call:failed", {
        callId,
        reason: "connection-timeout",
      });
    },

    async handleDisconnect(userId: string) {
      const call = callRegistry.getByUser(String(userId));
      if (!call) {
        return;
      }

      await service.endCall({
        userId,
        callId: call.callId,
        reason: "disconnected",
      });
    },

    getIceServers() {
      const stunUrls = (process.env.STUN_URL ?? "stun:stun.l.google.com:19302")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);

      const turnUrls = (process.env.TURN_URL ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);

      const iceServers: Array<Record<string, unknown>> = [];

      if (stunUrls.length > 0) {
        iceServers.push({ urls: stunUrls });
      }

      if (turnUrls.length > 0) {
        const turnServer: Record<string, unknown> = { urls: turnUrls };

        if (process.env.TURN_USERNAME) {
          turnServer.username = process.env.TURN_USERNAME;
        }

        if (process.env.TURN_CREDENTIAL) {
          turnServer.credential = process.env.TURN_CREDENTIAL;
        }

        iceServers.push(turnServer);
      }

      return iceServers;
    },

    async getHistory(userId) {
      return callRepository.findForUser(userId);
    },

    async getConversationHistory(userId, peerId) {
      const targetId = assertReceiverId(peerId);
      return callRepository.findBetweenUsers(userId, targetId);
    },
  };

  return service;
};
