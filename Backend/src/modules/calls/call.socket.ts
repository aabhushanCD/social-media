import { AppError } from "../../shared/errors/app-error.js";

const SIGNALING_EVENTS = 200;
const WINDOW_MS = 10_000;

const toErrorPayload = (error, callId) => ({
  callId,
  code: error instanceof AppError ? error.code : "CALL_ERROR",
  message:
    error instanceof AppError
      ? error.message
      : "The call could not be completed",
});

export const registerCallHandlers = ({ io, callService }) => {
  io.on("connection", (socket) => {
    const userId = socket.data.userId as string | undefined;

    if (!userId) {
      socket.disconnect(true);
      return;
    }

    let eventCount = 0;
    let windowStartedAt = Date.now();

    const guard =
      (handler: (payload: any) => Promise<unknown>) => async (payload: any) => {
        if (Date.now() - windowStartedAt > WINDOW_MS) {
          eventCount = 0;
          windowStartedAt = Date.now();
        }

        eventCount += 1;
        if (eventCount > SIGNALING_EVENTS) {
          socket.emit("call:error", {
            callId: payload?.callId,
            code: "RATE_LIMITED",
            message: "Too many signaling events. Please try again.",
          });
          return;
        }

        try {
          await handler(payload ?? {});
        } catch (error) {
          const callId =
            payload && typeof payload === "object" ? payload.callId : undefined;
          socket.emit("call:error", toErrorPayload(error, callId));
        }
      };

    socket.on(
      "call:start",
      guard((payload) =>
        callService.startCall({
          callerId: userId,
          receiverId: payload.receiverId,
          type: payload.type,
        }),
      ),
    );

    socket.on(
      "call:accept",
      guard((payload) =>
        callService.acceptCall({ userId, callId: payload.callId }),
      ),
    );

    socket.on(
      "call:reject",
      guard((payload) =>
        callService.rejectCall({ userId, callId: payload.callId }),
      ),
    );

    socket.on(
      "call:end",
      guard((payload) =>
        callService.endCall({
          userId,
          callId: payload.callId,
          reason: payload.reason || "ended",
        }),
      ),
    );

    socket.on(
      "call:connected",
      guard((payload) =>
        callService.markConnected({ userId, callId: payload.callId }),
      ),
    );

    socket.on(
      "webrtc:offer",
      guard((payload) =>
        callService.relaySignal({
          userId,
          callId: payload.callId,
          kind: "offer",
          value: payload.sdp,
        }),
      ),
    );

    socket.on(
      "webrtc:answer",
      guard((payload) =>
        callService.relaySignal({
          userId,
          callId: payload.callId,
          kind: "answer",
          value: payload.sdp,
        }),
      ),
    );

    socket.on(
      "webrtc:ice",
      guard((payload) =>
        callService.relaySignal({
          userId,
          callId: payload.callId,
          kind: "ice",
          value: payload.candidate,
        }),
      ),
    );

    socket.on("disconnect", () => {
      callService.handleDisconnect(userId).catch((error) => {
        console.error("Failed to clean up call after disconnect:", error);
      });
    });
  });
};
