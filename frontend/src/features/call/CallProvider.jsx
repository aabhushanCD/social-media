import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import { useNotify } from "@/features/notification/NotificationStore";

import CallOverlay from "./CallOverlay";
import { getIceServers } from "./call.service";

const CallContext = createContext(null);

const DEFAULT_ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

const RINGTONE_INTERVAL_MS = 1200;

const toSummary = (user) => ({
  _id: user?._id,
  name: user?.name || "User",
  imageUrl: user?.imageUrl,
});

const mediaErrorMessage = (error) => {
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera or microphone permission was denied.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found on this device.";
    case "NotReadableError":
      return "The camera or microphone is already in use by another app.";
    case "OverconstrainedError":
      return "This device cannot satisfy the requested media settings.";
    default:
      return error?.message || "Could not access camera or microphone.";
  }
};

export const CallProvider = ({ children }) => {
  const socket = useNotify();

  const [call, setCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [connectionState, setConnectionState] = useState("new");

  const callRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const iceServersRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const connectedSentRef = useRef(false);
  const mountedRef = useRef(true);
  const ringtoneRef = useRef({ context: null, timer: null });

  const setCallState = useCallback((next) => {
    const value = typeof next === "function" ? next(callRef.current) : next;
    callRef.current = value;
    if (mountedRef.current) {
      setCall(value);
    }
  }, []);

  const stopRingtone = useCallback(() => {
    const { context, timer } = ringtoneRef.current;

    if (timer) {
      clearInterval(timer);
    }

    if (context) {
      context.close?.().catch?.(() => {});
    }

    ringtoneRef.current = { context: null, timer: null };
  }, []);

  const startRingtone = useCallback(() => {
    stopRingtone();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      return;
    }

    try {
      const context = new AudioContextClass();
      const beep = () => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(
          0.08,
          context.currentTime + 0.02,
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          context.currentTime + 0.35,
        );

        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.4);
      };

      context.resume?.().catch?.(() => {});
      beep();
      ringtoneRef.current = {
        context,
        timer: setInterval(beep, RINGTONE_INTERVAL_MS),
      };
    } catch {
      // Browsers may block audio until a user gesture. The dialog still works.
    }
  }, [stopRingtone]);

  const cleanupCall = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    stopRingtone();
    pendingCandidatesRef.current = [];
    connectedSentRef.current = false;

    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (mountedRef.current) {
      setLocalStream(null);
      setRemoteStream(null);
      setMuted(false);
      setCameraOff(false);
      setConnectionState("new");
    }

    setCallState(null);
  }, [setCallState, stopRingtone]);

  const loadIceServers = useCallback(async () => {
    if (iceServersRef.current) {
      return iceServersRef.current;
    }

    try {
      const response = await getIceServers();
      const servers = response?.data?.iceServers;
      iceServersRef.current =
        Array.isArray(servers) && servers.length > 0
          ? servers
          : DEFAULT_ICE_SERVERS;
    } catch {
      iceServersRef.current = DEFAULT_ICE_SERVERS;
    }

    return iceServersRef.current;
  }, []);

  const getMedia = useCallback(async (type) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Calling requires HTTPS or localhost and a browser with media support.",
      );
    }

    const constraints =
      type === "video"
        ? { audio: true, video: { facingMode: "user" } }
        : { audio: true, video: false };

    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      throw new Error(mediaErrorMessage(error));
    }
  }, []);

  const flushCandidates = useCallback(async (peer) => {
    const candidates = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Failed to apply queued ICE candidate:", error);
      }
    }
  }, []);

  const createPeer = useCallback(async () => {
    if (peerRef.current) {
      return peerRef.current;
    }

    const iceServers = await loadIceServers();
    const peer = new RTCPeerConnection({ iceServers });

    peer.onicecandidate = (event) => {
      if (event.candidate && callRef.current?.callId) {
        socket.emit("webrtc:ice", {
          callId: callRef.current.callId,
          candidate: event.candidate,
        });
      }
    };

    peer.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) {
        setRemoteStream(stream);
      }
    };

    peer.onconnectionstatechange = () => {
      const state = peer.connectionState;
      setConnectionState(state);

      if (state === "connected") {
        const callId = callRef.current?.callId;
        setCallState((previous) =>
          previous
            ? {
                ...previous,
                status: "connected",
                connectedAt: previous.connectedAt ?? Date.now(),
              }
            : previous,
        );

        if (callId && !connectedSentRef.current) {
          connectedSentRef.current = true;
          socket.emit("call:connected", { callId });
        }
      } else if (state === "disconnected") {
        setCallState((previous) =>
          previous ? { ...previous, status: "reconnecting" } : previous,
        );

        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
        }

        reconnectTimerRef.current = setTimeout(() => {
          if (
            peerRef.current &&
            peerRef.current.connectionState !== "connected"
          ) {
            try {
              peerRef.current.restartIce();
            } catch (error) {
              console.error("ICE restart failed:", error);
            }
          }
        }, 2500);
      } else if (state === "failed") {
        setCallState((previous) =>
          previous ? { ...previous, status: "failed" } : previous,
        );
        toast.error("The call connection failed.");
      }
    };

    peerRef.current = peer;
    return peer;
  }, [loadIceServers, setCallState, socket]);

  const beginMediaAndPeer = useCallback(
    async (currentCall) => {
      if (peerRef.current) {
        return peerRef.current;
      }

      const stream = await getMedia(currentCall.type);

      if (
        !mountedRef.current ||
        !callRef.current ||
        (currentCall.callId && callRef.current.callId !== currentCall.callId)
      ) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("The call ended before media was ready.");
      }

      localStreamRef.current = stream;

      if (mountedRef.current) {
        setLocalStream(stream);
        setMuted(false);
        setCameraOff(false);
      }

      let peer;

      try {
        peer = await createPeer();
      } catch (error) {
        stream.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
        setLocalStream(null);
        throw error;
      }

      if (
        !callRef.current ||
        (currentCall.callId && callRef.current.callId !== currentCall.callId)
      ) {
        stream.getTracks().forEach((track) => track.stop());
        peer.close();
        peerRef.current = null;
        throw new Error("The call ended before media was ready.");
      }

      stream.getTracks().forEach((track) => peer.addTrack(track, stream));

      return peer;
    },
    [createPeer, getMedia],
  );

  const startCall = useCallback(
    ({ user, type }) => {
      if (!socket?.connected) {
        toast.error("Realtime connection is not ready. Try again.");
        return;
      }

      if (callRef.current) {
        toast.info("You are already in a call.");
        return;
      }

      if (!user?._id) {
        toast.error("Could not start the call.");
        return;
      }

      setCallState({
        callId: null,
        peer: toSummary(user),
        type,
        direction: "outgoing",
        status: "ringing",
        startedAt: Date.now(),
      });

      socket.emit("call:start", {
        receiverId: user._id,
        type,
      });
    },
    [setCallState, socket],
  );

  const acceptCall = useCallback(async () => {
    const current = callRef.current;

    if (
      !current ||
      current.direction !== "incoming" ||
      current.status !== "ringing"
    ) {
      return;
    }

    stopRingtone();
    setCallState((previous) =>
      previous ? { ...previous, status: "connecting" } : previous,
    );

    try {
      await beginMediaAndPeer(current);
      socket.emit("call:accept", { callId: current.callId });
    } catch (error) {
      socket.emit("call:reject", {
        callId: current.callId,
        reason: "media-error",
      });
      cleanupCall();
      toast.error(error.message);
    }
  }, [beginMediaAndPeer, cleanupCall, setCallState, socket, stopRingtone]);

  const rejectCall = useCallback(() => {
    const current = callRef.current;
    if (!current) {
      return;
    }

    if (current.callId) {
      socket.emit("call:reject", { callId: current.callId });
    }

    cleanupCall();
    toast.info("Call declined.");
  }, [cleanupCall, socket]);

  const endCall = useCallback(() => {
    const current = callRef.current;
    if (!current) {
      return;
    }

    socket.emit("call:end", {
      callId: current.callId ?? undefined,
      reason: "ended",
    });

    cleanupCall();
  }, [cleanupCall, socket]);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (!track) {
      toast.info("No microphone track is available.");
      return;
    }

    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (!track) {
      toast.info("This is an audio call.");
      return;
    }

    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  }, []);

  const switchCamera = useCallback(async () => {
    const current = callRef.current;
    const currentStream = localStreamRef.current;

    if (!current || current.type !== "video" || !currentStream) {
      return;
    }

    const currentTrack = currentStream.getVideoTracks()[0];
    if (!currentTrack) {
      toast.info("No camera track is available.");
      return;
    }

    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(
        (device) => device.kind === "videoinput",
      );

      if (devices.length < 2) {
        toast.info("No other camera was found.");
        return;
      }

      const currentDeviceId = currentTrack.getSettings().deviceId;
      const currentIndex = devices.findIndex(
        (device) => device.deviceId === currentDeviceId,
      );
      const nextDevice = devices[(currentIndex + 1) % devices.length];

      const replacement = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: nextDevice.deviceId } },
        audio: false,
      });
      const nextTrack = replacement.getVideoTracks()[0];

      if (!nextTrack) {
        return;
      }

      const sender = peerRef.current
        ?.getSenders()
        .find((item) => item.track?.kind === "video");

      if (sender) {
        await sender.replaceTrack(nextTrack);
      }

      currentTrack.stop();

      const nextStream = new MediaStream([
        ...currentStream.getAudioTracks(),
        nextTrack,
      ]);

      localStreamRef.current = nextStream;
      setLocalStream(nextStream);
      setCameraOff(false);
    } catch (error) {
      toast.error(mediaErrorMessage(error));
    }
  }, []);

  const handleCallerAccepted = useCallback(
    async ({ callId }) => {
      const current = callRef.current;

      if (!current || current.direction !== "outgoing") {
        return;
      }

      if (current.callId && callId !== current.callId) {
        return;
      }

      setCallState((previous) =>
        previous
          ? {
              ...previous,
              callId: callId ?? previous.callId,
              status: "connecting",
            }
          : previous,
      );

      try {
        const peer = await beginMediaAndPeer(current);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit("webrtc:offer", {
          callId: callId ?? current.callId,
          sdp: offer,
        });
      } catch (error) {
        socket.emit("call:end", {
          callId: callId ?? current.callId,
          reason: "media-error",
        });
        cleanupCall();
        toast.error(error.message);
      }
    },
    [beginMediaAndPeer, cleanupCall, setCallState, socket],
  );

  const handleOffer = useCallback(
    async ({ callId, sdp }) => {
      const current = callRef.current;

      if (!current || current.callId !== callId) {
        return;
      }

      try {
        const peer = peerRef.current ?? (await beginMediaAndPeer(current));
        await peer.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushCandidates(peer);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit("webrtc:answer", { callId, sdp: answer });
      } catch (error) {
        socket.emit("call:end", { callId, reason: "media-error" });
        cleanupCall();
        toast.error(error.message);
      }
    },
    [beginMediaAndPeer, cleanupCall, flushCandidates, socket],
  );

  const handleAnswer = useCallback(
    async ({ callId, sdp }) => {
      const current = callRef.current;

      if (!current || current.callId !== callId || !peerRef.current) {
        return;
      }

      try {
        await peerRef.current.setRemoteDescription(
          new RTCSessionDescription(sdp),
        );
        await flushCandidates(peerRef.current);
      } catch (error) {
        toast.error("Could not complete the call connection.");
        console.error(error);
      }
    },
    [flushCandidates],
  );

  const handleIce = useCallback(async ({ callId, candidate }) => {
    const current = callRef.current;

    if (!current || current.callId !== callId || !candidate) {
      return;
    }

    const peer = peerRef.current;

    if (peer?.remoteDescription) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Failed to add ICE candidate:", error);
      }
    } else {
      pendingCandidatesRef.current.push(candidate);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      cleanupCall();
    };
  }, [cleanupCall]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const onIncoming = (payload) => {
      if (!payload?.callId) {
        return;
      }

      if (callRef.current) {
        socket.emit("call:reject", { callId: payload.callId });
        return;
      }

      setCallState({
        callId: payload.callId,
        peer: toSummary(payload.caller),
        type: payload.type,
        direction: "incoming",
        status: "ringing",
        startedAt: payload.startedAt ?? Date.now(),
      });
      startRingtone();
    };

    const onRinging = (payload) => {
      setCallState((previous) => {
        if (!previous || previous.direction !== "outgoing") {
          return previous;
        }

        return {
          ...previous,
          callId: payload.callId,
          type: payload.type ?? previous.type,
          peer: payload.receiver ? toSummary(payload.receiver) : previous.peer,
          startedAt: payload.startedAt ?? previous.startedAt,
        };
      });
    };

    const onAccepted = (payload) => {
      stopRingtone();
      handleCallerAccepted(payload);
    };

    const onConnected = () => {
      stopRingtone();
      setCallState((previous) =>
        previous
          ? {
              ...previous,
              status: "connected",
              connectedAt: previous.connectedAt ?? Date.now(),
            }
          : previous,
      );
    };

    const onRejected = () => {
      cleanupCall();
      toast.info("The call was declined.");
    };

    const onEnded = ({ reason } = {}) => {
      cleanupCall();
      toast.info(
        reason === "disconnected"
          ? "The call was disconnected."
          : "Call ended.",
      );
    };

    const onMissed = () => {
      cleanupCall();
      toast.info("Missed call.");
    };

    const onFailed = () => {
      cleanupCall();
      toast.error("The call failed.");
    };

    const onError = ({ message } = {}) => {
      cleanupCall();
      toast.error(message || "The call could not be completed.");
    };

    const onDisconnect = () => {
      if (callRef.current) {
        cleanupCall();
        toast.error("Realtime connection was lost.");
      }
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:ringing", onRinging);
    socket.on("call:accepted", onAccepted);
    socket.on("call:connected", onConnected);
    socket.on("call:rejected", onRejected);
    socket.on("call:ended", onEnded);
    socket.on("call:missed", onMissed);
    socket.on("call:failed", onFailed);
    socket.on("call:error", onError);
    socket.on("webrtc:offer", handleOffer);
    socket.on("webrtc:answer", handleAnswer);
    socket.on("webrtc:ice", handleIce);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:ringing", onRinging);
      socket.off("call:accepted", onAccepted);
      socket.off("call:connected", onConnected);
      socket.off("call:rejected", onRejected);
      socket.off("call:ended", onEnded);
      socket.off("call:missed", onMissed);
      socket.off("call:failed", onFailed);
      socket.off("call:error", onError);
      socket.off("webrtc:offer", handleOffer);
      socket.off("webrtc:answer", handleAnswer);
      socket.off("webrtc:ice", handleIce);
      socket.off("disconnect", onDisconnect);
    };
  }, [
    cleanupCall,
    handleAnswer,
    handleCallerAccepted,
    handleIce,
    handleOffer,
    setCallState,
    socket,
    startRingtone,
    stopRingtone,
  ]);

  useEffect(() => {
    const endOnUnload = () => {
      const current = callRef.current;
      if (current?.callId && socket) {
        socket.emit("call:end", {
          callId: current.callId,
          reason: "page-unload",
        });
      }
      cleanupCall();
    };

    window.addEventListener("pagehide", endOnUnload);
    window.addEventListener("beforeunload", endOnUnload);

    return () => {
      window.removeEventListener("pagehide", endOnUnload);
      window.removeEventListener("beforeunload", endOnUnload);
    };
  }, [cleanupCall, socket]);

  const value = useMemo(
    () => ({
      call,
      localStream,
      remoteStream,
      muted,
      cameraOff,
      connectionState,
      startCall,
      acceptCall,
      rejectCall,
      endCall,
      toggleMute,
      toggleCamera,
      switchCamera,
    }),
    [
      call,
      localStream,
      remoteStream,
      muted,
      cameraOff,
      connectionState,
      startCall,
      acceptCall,
      rejectCall,
      endCall,
      toggleMute,
      toggleCamera,
      switchCamera,
    ],
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallOverlay />
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const context = useContext(CallContext);

  if (!context) {
    throw new Error("useCall must be used within CallProvider");
  }

  return context;
};
