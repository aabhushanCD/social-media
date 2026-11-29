# Audio and Video Calling

> Status: one-to-one audio/video calling is implemented and compile-verified.
> Real-device, TURN, and multi-instance validation is still required. See [TESTING_STRATEGY.md](TESTING_STRATEGY.md).

This directory documents the calling subsystem: signaling, WebRTC, media handling, call lifecycle, persistence, security, and testing.

## Scope

- One-to-one **audio** and **video** calls.
- Calls are restricted to accepted friends.
- Calls are initiated from the chat screen.
- Incoming calls appear globally, regardless of the current page.
- Call history is persisted and shown inline in the chat thread.
- Out of scope: group calls, screen sharing, recording, E2EE, PSTN.

## Stack

| Layer | Technology |
|---|---|
| Signaling | Socket.IO 4 over the existing authenticated socket |
| Media | Browser WebRTC (`RTCPeerConnection`) |
| Backend | Express 5 + TypeScript + Mongoose |
| Persistence | MongoDB `calls` collection |
| NAT traversal | STUN by default; TURN via environment configuration |

## Current Verdict

The original implementation was nonfunctional: event names did not match, the receiver never mounted a media component, the caller-cancel event was not handled, there was no call identity, and sockets trusted a client-supplied user ID.

The current implementation fixes those root causes with:

- JWT/cookie authentication for Socket.IO.
- A server-authoritative call registry with busy/timeout handling.
- A single `callId` per call.
- Validated signaling restricted to the two participants.
- A single frontend `CallProvider` and state machine.
- One peer connection per call, with ICE candidate queuing and restart.
- Audio/video constraints, mute, camera toggle, camera switching, and cleanup.
- Best-effort speaker/earpiece and output-device selection via `setSinkId`, with a system-routing fallback.
- Persisted call records and an ICE-configuration endpoint.
- Removal of the broken `/web`, `Audio_Video`, `CallPopup`, and `useWebRtc` implementations.

## File Map

### Backend

```txt
Backend/socketIo.ts                         authenticated socket handshake + room join
Backend/index.ts                            wires the call module
Backend/src/modules/calls/
  call.types.ts                             call session/types
  call.model.ts                             persisted call records
  call.repository.ts                        call persistence queries
  call.registry.ts                          in-memory active-call ownership + busy checks
  call.service.ts                           lifecycle, authorization, timeouts, persistence
  call.validation.ts                        callId/type/SDP/candidate validation
  call.socket.ts                            socket event handlers + rate limit
  call.controller.ts                        ICE config and history endpoints
  call.routes.ts                            /api/call routes
  call.module.ts                            factory wiring
```

### Frontend

```txt
frontend/src/features/call/
  CallProvider.jsx                          single call state/media/peer/socket owner
  CallOverlay.jsx                           incoming/outgoing/active call UI + output controls
  useCallAudioOutput.js                     output enumeration, sink application, speaker toggle
  call.audio-output.js                      pure output classification/selection helpers
  call.service.js                           ICE config + history API
frontend/tests/call.audio-output.test.js    output helper unit tests
frontend/src/main.jsx                       mounts CallProvider
frontend/src/features/message/ChatBox.jsx   audio/video call buttons
frontend/src/features/notification/NotificationStore.jsx
                                            cookie-authenticated socket client
```

## Signaling Events

### Client → server

| Event | Payload |
|---|---|
| `call:start` | `{ receiverId, type: "audio" \| "video" }` |
| `call:accept` | `{ callId }` |
| `call:reject` | `{ callId }` |
| `call:end` | `{ callId, reason? }` |
| `call:connected` | `{ callId }` |
| `webrtc:offer` | `{ callId, sdp }` |
| `webrtc:answer` | `{ callId, sdp }` |
| `webrtc:ice` | `{ callId, candidate }` |

### Server → client

| Event | Meaning |
|---|---|
| `call:ringing` | Caller’s call was created and is ringing |
| `call:incoming` | Receiver has an incoming call |
| `call:accepted` | Receiver accepted; caller should create an offer |
| `call:connected` | Peer connection reached `connected` |
| `call:rejected` | Receiver declined |
| `call:ended` | Call ended (either side, or disconnect/unload) |
| `call:missed` | Ringing timed out |
| `call:failed` | Connection/setup timed out or failed |
| `call:error` | Authorization/validation/busy/rate-limit error |
| `webrtc:offer` | Remote SDP offer |
| `webrtc:answer` | Remote SDP answer |
| `webrtc:ice` | Remote ICE candidate |

## Call States

```txt
idle
  -> outgoing-ringing -> connecting -> connected -> ended
  -> incoming-ringing -> connecting -> connected -> ended
  -> incoming-ringing -> rejected | missed
  -> outgoing-ringing -> rejected | missed | failed
  -> connecting -> failed
  -> connected -> reconnecting -> connected | failed | ended
```

The backend tracks `ringing`, `connecting`, `connected`, `ended`, `rejected`, `missed`, and `failed`. The frontend uses the same states plus `reconnecting`.

## Configuration

Backend environment:

```txt
STUN_URL=stun:stun.l.google.com:19302
TURN_URL=
TURN_USERNAME=
TURN_CREDENTIAL=
CALL_RING_TIMEOUT_MS=35000
CALL_CONNECT_TIMEOUT_MS=25000
```

TURN is **required for reliable calls** across restrictive NAT/firewalls. Without it, calls may connect only on friendly networks.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/call/ice` | Authenticated ICE server configuration |
| GET | `/api/call/history` | Recent calls for the current user |
| GET | `/api/call/history/:peerId` | Terminal calls between the current user and a peer |

## Documentation Index

| Document | Contents |
|---|---|
| [CURRENT_IMPLEMENTATION.md](CURRENT_IMPLEMENTATION.md) | Detailed as-built flow and file responsibilities |
| [ISSUES_AND_ROOT_CAUSES.md](ISSUES_AND_ROOT_CAUSES.md) | Original defects, root causes, and resolution status |
| [PROPOSED_ARCHITECTURE.md](PROPOSED_ARCHITECTURE.md) | Call registry, protocol, state machine, security, scaling |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Phased work with completion status and remaining tasks |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | Unit, integration, signaling, WebRTC, and manual matrices |

## Important Operational Notes

1. Calling requires **HTTPS** (or localhost) for `getUserMedia`.
2. Socket authentication depends on the `accessToken` cookie being sent with the Socket.IO handshake.
3. The active-call registry is **in-memory**. A multi-instance backend requires a shared registry and Socket.IO Redis adapter.
4. Users must be friends before calling.
5. If TURN is not configured, expect failures on some mobile/corporate networks.
6. Call history is persisted and shown inline in chat; a dedicated history page is not implemented yet.
