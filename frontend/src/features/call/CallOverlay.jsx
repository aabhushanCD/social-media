import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getInitials } from "@/utils/getInitials";

import { useCall } from "./CallProvider";

const formatDuration = (seconds) => {
  const safeSeconds = Math.max(0, seconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remaining = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remaining,
    ).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(
    2,
    "0",
  )}`;
};

const Avatar = ({ user, size = "h-20 w-20 text-2xl" }) => (
  <div
    className={`flex ${size} items-center justify-center overflow-hidden rounded-full bg-gray-700 font-semibold text-white`}
  >
    {user?.imageUrl ? (
      <img
        src={user.imageUrl}
        alt={user.name || "User"}
        className="h-full w-full object-cover"
      />
    ) : (
      getInitials(user?.name)
    )}
  </div>
);

const CallOverlay = () => {
  const {
    call,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    connectionState,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
    switchCamera,
  } = useCall();

  const [elapsed, setElapsed] = useState(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream ?? null;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream ?? null;
      remoteVideoRef.current?.play().catch(() => setAudioBlocked(true));
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream ?? null;
      remoteAudioRef.current?.play().catch(() => setAudioBlocked(true));
    }
  }, [remoteStream, call?.type]);

  useEffect(() => {
    if (!call?.connectedAt) {
      setElapsed(0);
      return undefined;
    }

    const update = () => {
      setElapsed(Math.floor((Date.now() - call.connectedAt) / 1000));
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [call?.connectedAt]);

  useEffect(() => {
    setAudioBlocked(false);
  }, [call?.callId]);

  if (!call) {
    return null;
  }

  const isIncoming = call.direction === "incoming" && call.status === "ringing";
  const isOutgoing = call.direction === "outgoing" && call.status === "ringing";
  const isVideo = call.type === "video";

  if (isIncoming) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
          <div className="mx-auto flex justify-center">
            <Avatar user={call.peer} size="h-24 w-24 text-3xl" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-gray-900">
            {call.peer?.name}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Incoming {isVideo ? "video" : "audio"} call
          </p>

          <div className="mt-6 flex justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                aria-label="Reject call"
                className="h-12 w-12 rounded-full bg-red-500 p-0 text-white hover:bg-red-600"
                onClick={rejectCall}
              >
                <PhoneOff size={20} />
              </Button>
              <span className="text-xs text-gray-500">Decline</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                aria-label="Accept call"
                className="h-12 w-12 rounded-full bg-green-500 p-0 text-white hover:bg-green-600"
                onClick={acceptCall}
              >
                <Phone size={20} />
              </Button>
              <span className="text-xs text-gray-500">Accept</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isOutgoing) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
          <div className="mx-auto flex justify-center">
            <Avatar user={call.peer} size="h-24 w-24 text-3xl" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-gray-900">
            {call.peer?.name}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Calling… {isVideo ? "Video" : "Audio"}
          </p>

          <Button
            type="button"
            className="mt-6 h-12 w-12 rounded-full bg-red-500 p-0 text-white hover:bg-red-600"
            aria-label="Cancel call"
            onClick={endCall}
          >
            <PhoneOff size={20} />
          </Button>
        </div>
      </div>
    );
  }

  const statusLabel =
    call.status === "connecting"
      ? "Connecting…"
      : call.status === "reconnecting" || connectionState === "disconnected"
        ? "Reconnecting…"
        : call.status === "failed" || connectionState === "failed"
          ? "Connection failed"
          : formatDuration(elapsed);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-gray-950 text-white">
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {isVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Avatar user={call.peer} size="h-28 w-28 text-4xl" />
            <p className="text-lg font-medium">{call.peer?.name}</p>
          </div>
        )}

        {!isVideo || !remoteStream ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
            {isVideo && (
              <>
                <Avatar user={call.peer} size="h-24 w-24 text-3xl" />
                <p className="text-sm text-white/70">Waiting for video…</p>
              </>
            )}
          </div>
        ) : null}

        {isVideo && (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute right-4 top-4 h-32 w-24 rounded-lg border border-white/30 bg-black object-cover shadow-lg sm:h-40 sm:w-28"
          />
        )}

        <div className="absolute left-4 top-4 rounded-lg bg-black/40 px-3 py-2 backdrop-blur-sm">
          <p className="text-sm font-medium">{call.peer?.name}</p>
          <p className="text-xs text-white/70">
            {statusLabel}
            {call.type === "video" ? " · Video" : " · Audio"}
          </p>
        </div>

        {audioBlocked && (
          <button
            type="button"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-lg"
            onClick={() => {
              remoteVideoRef.current?.play().catch(() => {});
              remoteAudioRef.current?.play().catch(() => {});
              setAudioBlocked(false);
            }}
          >
            Tap to enable sound
          </button>
        )}

        {!isVideo && <audio ref={remoteAudioRef} autoPlay className="hidden" />}
      </div>

      <div className="flex items-center justify-center gap-4 bg-black/40 px-4 py-5 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-1">
          <Button
            type="button"
            aria-label={muted ? "Unmute microphone" : "Mute microphone"}
            className={`h-12 w-12 rounded-full p-0 ${
              muted
                ? "bg-white text-gray-900 hover:bg-gray-200"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
            onClick={toggleMute}
          >
            {muted ? <MicOff size={20} /> : <Mic size={20} />}
          </Button>
          <span className="text-[11px] text-white/70">
            {muted ? "Unmute" : "Mute"}
          </span>
        </div>

        {isVideo && (
          <div className="flex flex-col items-center gap-1">
            <Button
              type="button"
              aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
              className={`h-12 w-12 rounded-full p-0 ${
                cameraOff
                  ? "bg-white text-gray-900 hover:bg-gray-200"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
              onClick={toggleCamera}
            >
              {cameraOff ? <VideoOff size={20} /> : <Video size={20} />}
            </Button>
            <span className="text-[11px] text-white/70">
              {cameraOff ? "Camera on" : "Camera off"}
            </span>
          </div>
        )}

        {isVideo && (
          <div className="flex flex-col items-center gap-1">
            <Button
              type="button"
              aria-label="Switch camera"
              className="h-12 w-12 rounded-full bg-white/15 p-0 text-white hover:bg-white/25"
              onClick={switchCamera}
            >
              <SwitchCamera size={20} />
            </Button>
            <span className="text-[11px] text-white/70">Switch</span>
          </div>
        )}

        <div className="flex flex-col items-center gap-1">
          <Button
            type="button"
            aria-label="End call"
            className="h-12 w-12 rounded-full bg-red-500 p-0 text-white hover:bg-red-600"
            onClick={endCall}
          >
            <PhoneOff size={20} />
          </Button>
          <span className="text-[11px] text-white/70">End</span>
        </div>
      </div>
    </div>
  );
};

export default CallOverlay;
