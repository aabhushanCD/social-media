# Current Calling Implementation

> Verified against source after the calling rewrite. Last updated: 2026-11-28.

## 1. High-Level Architecture

```mermaid
flowchart LR
    A[Caller SPA] -->|Socket.IO: call:start| S[Express + Socket.IO]
    B[Receiver SPA] <-->|Socket.IO: incoming/accept/offer/answer/ICE| S
    S -->|in-memory registry| R[(Active calls)]
    S -->|persist lifecycle| DB[(MongoDB calls)]
    A <-->|WebRTC media| B
    A -->|GET /api/call/ice| S
    B -->|GET /api/call/ice| S
```

- Socket.IO handles signaling only.
- WebRTC carries audio/video peer-to-peer.
- The server owns call identity, participants, state, timeouts, and busy checks.
- Media is never sent through the server.

## 2. Backend Files

| File | Responsibility |
|---|---|
| `Backend/socketIo.ts` | Creates the Socket.IO server; verifies the `accessToken` cookie; joins the socket to the verified user’s room |
| `Backend/index.ts` | Creates the call module and mounts `/api/call` |
| `Backend/src/modules/calls/call.types.ts` | `CallType`, `CallStatus`, `CallSession` |
| `Backend/src/modules/calls/call.model.ts` | Persisted call record and indexes |
| `Backend/src/modules/calls/call.repository.ts` | Create, update by `callId`, list history |
| `Backend/src/modules/calls/call.registry.ts` | Active call map and per-user ownership map |
| `Backend/src/modules/calls/call.service.ts` | Authorization, transitions, timers, persistence, ICE config |
| `Backend/src/modules/calls/call.validation.ts` | Call ID/type/receiver/SDP/candidate validation |
| `Backend/src/modules/calls/call.socket.ts` | Authenticated socket event handlers and rate limiting |
| `Backend/src/modules/calls/call.controller.ts` | ICE config and history endpoints |
| `Backend/src/modules/calls/call.routes.ts` | `/ice` and `/history` routes |
| `Backend/src/modules/calls/call.module.ts` | Factory wiring and socket-handler registration |
| `Backend/src/modules/friends/friend.service.ts` | `areFriends` check used for call authorization |
| `Backend/src/shared/realtime/realtime.service.ts` | `emitToUser` / `emitToUsers` helpers |

## 3. Frontend Files

| File | Responsibility |
|---|---|
| `frontend/src/features/call/CallProvider.jsx` | Single owner of call state, socket events, media, peer connection, controls, cleanup |
| `frontend/src/features/call/CallOverlay.jsx` | Incoming, outgoing, and active call UI; speaker/output controls |
| `frontend/src/features/call/useCallAudioOutput.js` | Enumerates output devices, applies `setSinkId`, remembers the selection |
| `frontend/src/features/call/call.audio-output.js` | Pure output classification and speaker/earpiece selection helpers |
| `frontend/src/features/call/call.service.js` | ICE configuration and call history API |
| `frontend/src/main.jsx` | Mounts `CallProvider` inside auth and notification providers |
| `frontend/src/features/message/ChatBox.jsx` | Audio/video call buttons in the chat header; merges inline call history into the conversation |
| `frontend/src/features/notification/NotificationStore.jsx` | Cookie-authenticated Socket.IO client |
| `frontend/src/App.jsx` | Route shell only; no call state |
| `frontend/src/routes/AppRoutes.jsx` | No `/web` call route |

Removed: `Audio_Video.jsx`, `useWebRtc.jsx`, `CallPopup.jsx`, and the `/web` route.

## 4. Authentication and Authorization

### Socket handshake

1. The browser sends the httpOnly `accessToken` cookie with the Socket.IO handshake (`withCredentials`).
2. `socketIo.ts` parses the cookie header.
3. The JWT is verified with `JWT_SECRET`.
4. Only tokens with no `purpose` or `purpose === "access"` are accepted.
5. The verified `userId` is stored in `socket.data.userId`.
6. The socket joins a room named by that user ID.

The client no longer supplies `auth.userId`.

### Call authorization

`call.service.ts` enforces:

- Caller and receiver are not the same user.
- Receiver exists.
- `friendService.areFriends(callerId, receiverId)` is true.
- Neither user is already in an active call (`callRegistry`).
- Every accept/reject/end/offer/answer/ICE event comes from a participant of that `callId`.
- Only the caller can send an offer; only the receiver can send an answer.
- Signaling is only accepted in `connecting`/`connected`.

## 5. Call Lifecycle

### 5.1 Start

1. Caller clicks the audio or video button in `ChatBox`.
2. `CallProvider.startCall` sets local state to `outgoing/ringing`.
3. Client emits `call:start { receiverId, type }`.
4. Server validates auth, existence, friendship, and busy state.
5. Registry creates a `callId` and reserves both users.
6. Server persists a `calls` document with `status: "ringing"`.
7. Server schedules the ringing timeout (default 35s).
8. Server emits:
   - `call:ringing` to the caller with `callId` and receiver summary;
   - `call:incoming` to the receiver with caller summary and call type.

### 5.2 Incoming

1. `CallProvider` receives `call:incoming`.
2. If already in a call, it emits `call:reject` for the new call.
3. Otherwise it sets `incoming/ringing`, starts an oscillator ringtone, and shows the global call dialog.
4. No camera/microphone is acquired until the receiver accepts.

### 5.3 Accept

1. Receiver clicks Accept.
2. `CallProvider.acceptCall` stops the ringtone.
3. It requests `getUserMedia` using audio-only or video+audio constraints.
4. It creates the `RTCPeerConnection`, adds local tracks, and registers ICE/track/connection handlers.
5. It emits `call:accept { callId }`.
6. Server validates receiver/ringing, marks the call `connecting`, persists the state, clears the ringing timer, and starts the connect timeout.
7. Server emits `call:accepted` to the caller.

Creating the peer before emitting accept prevents a race where the caller’s offer arrives before the receiver can handle it.

### 5.4 Offer / Answer / ICE

1. Caller receives `call:accepted`.
2. Caller acquires media and creates the peer if not already created.
3. Caller creates an SDP offer, sets it locally, and emits `webrtc:offer { callId, sdp }`.
4. Receiver sets the remote description, flushes queued ICE candidates, creates an answer, and emits `webrtc:answer { callId, sdp }`.
5. Caller sets the remote answer and flushes queued candidates.
6. ICE candidates are sent as they are generated:
   - remote candidates arriving before the remote description are queued;
   - queued candidates are flushed after `setRemoteDescription`.
7. On `connectionState === "connected"`, the client emits `call:connected`.
8. Server marks the call `connected`, persists `answeredAt`, clears the connect timeout, and emits `call:connected` to both users.

### 5.5 Media and Controls

| Control | Implementation |
|---|---|
| Mute/unmute | Toggles `MediaStreamTrack.enabled` on the local audio track |
| Camera on/off | Toggles `MediaStreamTrack.enabled` on the local video track |
| Switch camera | Enumerates `videoinput` devices, requests the next camera, and uses `RTCRtpSender.replaceTrack` |
| Remote audio | Hidden `<audio>` element for audio calls; routed through the selected `audiooutput` when supported |
| Remote video | `<video>` element for video calls; remote audio uses the same output selection |
| Audio output | `useCallAudioOutput` enumerates `audiooutput`, applies `HTMLMediaElement.setSinkId`, and offers a speaker/earpiece toggle plus device picker where exposed |
| Local preview | Muted, `playsInline` `<video>` PiP |
| Autoplay blocked | "Tap to enable sound" button retries `play()` |

### 5.6 End / Reject / Timeout

| Transition | Behavior |
|---|---|
| Caller or receiver ends | Client emits `call:end`; server marks `ended`, clears timers/registry, persists `endedAt`/`endedBy`/duration, and emits `call:ended` to both |
| Receiver rejects | Client emits `call:reject`; server marks `rejected`, persists, and emits `call:rejected` to the caller |
| No answer | Server ringing timer marks `missed`, persists, and emits `call:missed` to both |
| Connection setup timeout | Server connect timer marks `failed`, persists, and emits `call:failed` to both |
| Socket disconnect | Server ends the active call with reason `disconnected` and notifies the other participant |
| Page unload | Client best-effort emits `call:end` with reason `page-unload` and stops local media |

All terminal paths persist the final call and emit `call:history` to both participants so an open chat can append or refresh the inline call row.
| Local cleanup | Closes peer, stops all local tracks, clears queues/timers/ringtone, resets state |

### 5.7 Reconnection

- `RTCPeerConnection.connectionState === "disconnected"` switches the UI to `reconnecting`.
- After ~2.5 seconds, the client calls `restartIce()` while the socket remains connected.
- `connected` restores the UI.
- `failed` shows a failure state; the user can end the call.
- Socket disconnect ends the call rather than attempting a full call-state resync.

## 6. Signaling Payloads

### Client → server

```txt
call:start       { receiverId, type }
call:accept      { callId }
call:reject      { callId }
call:end         { callId, reason? }
call:connected   { callId }
webrtc:offer     { callId, sdp }
webrtc:answer    { callId, sdp }
webrtc:ice       { callId, candidate }
```

### Server → client

```txt
call:ringing     { callId, type, receiver, startedAt }
call:incoming    { callId, type, caller, startedAt }
call:accepted    { callId }
call:connected   { callId }
call:rejected    { callId }
call:ended       { callId, reason, endedBy }
call:missed      { callId, reason }
call:failed      { callId, reason }
call:history     { callId, callerId, receiverId, type, status, startedAt, endedAt, durationSeconds }
call:error       { callId?, code, message }
webrtc:offer     { callId, from, sdp }
webrtc:answer    { callId, from, sdp }
webrtc:ice       { callId, from, candidate }
```

## 7. Persistence

Collection: `calls`.

| Field | Type | Notes |
|---|---|---|
| `callId` | String | Unique UUID; used by signaling |
| `callerId` | ObjectId → User | Required |
| `receiverId` | ObjectId → User | Required |
| `type` | String | `audio` or `video` |
| `status` | String | `ringing`, `connecting`, `connected`, `ended`, `rejected`, `missed`, `failed` |
| `startedAt` | Date | Call creation |
| `answeredAt` | Date | Set on `connected` |
| `endedAt` | Date | Set on terminal state |
| `endedBy` | ObjectId → User | Null for timeout/failure |
| `durationSeconds` | Number | Computed from `answeredAt` |
| `reason` | String | `ended`, `rejected`, `no-answer`, `connection-timeout`, `disconnected`, `page-unload`, `media-error` |
| `createdAt`, `updatedAt` | Date | Timestamps |

Indexes:

- `{ callId: 1 }` unique.
- `{ callerId: 1, createdAt: -1 }`.
- `{ receiverId: 1, createdAt: -1 }`.

History endpoint: `GET /api/call/history` returns the latest 25 calls for the current user.

## 8. ICE Configuration

`GET /api/call/ice` returns servers derived from:

```txt
STUN_URL
TURN_URL
TURN_USERNAME
TURN_CREDENTIAL
```

The client caches the response for the session and falls back to Google STUN if the request fails.

## 9. Current Limitations

| Limitation | Impact |
|---|---|
| TURN is not configured by default | Calls can fail behind symmetric NAT/corporate firewalls |
| Inline call history only | `ChatBox` shows terminal call rows from `GET /api/call/history/:peerId`; no dedicated call-history page |
| Audio output selection is browser-dependent | Speaker/earpiece routing uses `setSinkId`; iOS Safari and some Android browsers only expose the system route |
| No microphone device selector | Users cannot choose the input microphone in-app |
| No screen sharing or group calls | Out of scope |
| No multi-instance registry | Multiple backend instances would split active calls |
| Socket disconnect ends the call | No full reconnection/resync |
| Ringtone may be blocked until a gesture | Browser autoplay policy |
| No online/presence check | Calling an offline user rings until timeout |
| Automated tests are partial | 38 backend call/message/post/settings unit tests and 19 frontend helper tests exist; no socket-integration or browser-WebRTC tests |
| No call metrics/log correlation | Diagnostics rely on server logs |
| Call history retention is unbounded | No TTL/archival policy |

## 10. Verified vs Unverified

**Verified by commands:**

- Backend `npm run typecheck` and `npm run build`.
- Frontend `npm run lint` (0 errors) and `npm run build`.
- `Backend npm test`: 38 passing tests for registry, validation, lifecycle, busy, signal direction, call history, message deletion, post likes, settings, and preference enforcement.
- `frontend npm test`: 19 passing tests for audio-output classification, speaker/earpiece selection, message timeline/call-label helpers, and latest-message previews.
- Mocked call-service lifecycle check: ringing → incoming → accepted → connected → ended; busy rejection.

**Not yet verified:**

- Real two-browser media connection.
- TURN relay behavior.
- Permission-denied behavior on real devices.
- iOS Safari/Android behavior.
- Multi-instance deployment.
- Notification/chat regression in a running app.
