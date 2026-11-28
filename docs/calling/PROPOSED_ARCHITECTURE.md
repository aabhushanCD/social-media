# Proposed Calling Architecture

> This is the target architecture for one-to-one audio/video calling. The core of it is now implemented; remaining work is called out in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## 1. Goals

- Reliable one-to-one audio and video calls.
- One clear call owner per client.
- Server-authoritative call state and identity.
- Authenticated and authorized signaling.
- Predictable lifecycle: ringing, connecting, connected, ended, rejected, missed, failed.
- Safe media handling on every path: permission, track toggles, cleanup.
- Works across restrictive NAT/firewalls when TURN is configured.
- Extensible without replacing Socket.IO or WebRTC.
- Minimal new infrastructure for the current single-instance deployment.

## 2. Non-Goals

- Group calls.
- Screen sharing.
- Call recording.
- PSTN/SIP integration.
- End-to-end encryption beyond WebRTC’s DTLS-SRTP.
- A standalone signaling microservice.

## 3. System Context

```mermaid
flowchart TB
    subgraph ClientA[Caller]
      UI1[Chat / Call UI]
      CP1[CallProvider]
      PC1[RTCPeerConnection]
    end

    subgraph ClientB[Receiver]
      UI2[Incoming / Active Call UI]
      CP2[CallProvider]
      PC2[RTCPeerConnection]
    end

    subgraph Server[Backend]
      IO[Socket.IO signaling]
      AUTH[Socket JWT auth]
      REG[Call registry]
      SVC[Call service]
      DB[(MongoDB calls)]
      ICE[ICE config]
    end

    UI1 --> CP1
    UI2 --> CP2
    CP1 <-->|call + webrtc events| IO
    CP2 <-->|call + webrtc events| IO
    IO --> AUTH
    AUTH --> REG
    IO --> SVC
    REG --> SVC
    SVC --> DB
    CP1 -->|GET /api/call/ice| ICE
    CP2 -->|GET /api/call/ice| ICE
    PC1 <-->|DTLS-SRTP media| PC2
```

Socket.IO remains the signaling transport. WebRTC remains the media transport. No additional realtime service is needed for one-to-one calling at this scale.

## 4. Backend Architecture

### 4.1 Module layout

```txt
src/modules/calls/
  call.types.ts       shared types
  call.model.ts       persistence
  call.repository.ts  queries
  call.registry.ts    active call ownership
  call.service.ts     lifecycle + authorization
  call.validation.ts  payload checks
  call.socket.ts      socket event registration
  call.controller.ts  REST handlers
  call.routes.ts      /api/call
  call.module.ts      factory
```

The module follows the repository/service/controller pattern used elsewhere. Socket handlers are registered by the module because they are transport-specific, not HTTP routes.

### 4.2 Responsibility split

| Component | Owns | Must not do |
|---|---|---|
| `call.registry` | Active calls, user → call ownership, busy checks | Persistence, socket I/O |
| `call.service` | Authorization, transitions, timers, persistence calls, event emission | Direct Mongo queries, direct socket listeners |
| `call.repository` | Call collection reads/writes | Business rules |
| `call.socket` | Socket event wiring, payload pass-through, error responses | Call state rules |
| `call.controller` | ICE config/history HTTP responses | Call state rules |
| `socketIo.ts` | Handshake auth, room join | Call business logic |

### 4.3 Registry semantics

- `Map<callId, CallSession>`.
- `Map<userId, callId>` for ownership.
- Creating a call reserves **both** participants.
- A second call involving either participant is rejected as busy.
- Ending/timing out removes both reservations.
- The registry is in-memory and single-process.

### 4.4 Persistence

The `calls` collection stores lifecycle metadata only. SDP and ICE are never persisted.

```txt
callId, callerId, receiverId, type, status,
startedAt, answeredAt, endedAt, endedBy,
durationSeconds, reason, createdAt, updatedAt
```

Indexes support history by caller/receiver and lookup by `callId`.

## 5. Frontend Architecture

### 5.1 CallProvider

`CallProvider` is mounted inside `AuthContextProvider` and `NotificationProvider` and wraps the route tree.

It owns:

- the single set of call socket listeners;
- the call state machine;
- media acquisition and local/remote streams;
- the `RTCPeerConnection`;
- ICE candidate queue and restart;
- mute/camera/switch controls;
- ringtone and cleanup;
- `beforeunload`/`pagehide` handling.

Components consume it through `useCall()`.

### 5.2 CallOverlay

`CallOverlay` renders based on call state:

- incoming ringing → caller info + Accept/Reject;
- outgoing ringing → callee info + Cancel;
- connecting/connected/reconnecting → remote media, local PiP, mute/camera/switch/end controls, timer, connection status;
- failure → failure label + End.

### 5.3 Client state machine

```txt
idle
  -> outgoing-ringing
  -> incoming-ringing
outgoing-ringing -> connecting -> connected -> ended
incoming-ringing -> connecting -> connected -> ended
incoming-ringing -> rejected | missed
outgoing-ringing -> rejected | missed | busy | failed
connecting -> failed
connected -> reconnecting -> connected | failed
```

The backend uses `ringing`, `connecting`, `connected`, `ended`, `rejected`, `missed`, `failed`. The client adds `reconnecting` for ICE/socket recovery UI.

## 6. Signaling Protocol

Every event includes `callId` after creation.

### 6.1 Start

```mermaid
sequenceDiagram
    participant A as Caller
    participant S as Server
    participant B as Receiver
    A->>S: call:start {receiverId,type}
    S->>S: auth, friend, busy checks
    S->>S: registry.create + persist ringing
    S-->>A: call:ringing {callId,receiver,type}
    S-->>B: call:incoming {callId,caller,type}
    S->>S: ringing timeout 35s
```

### 6.2 Accept and connect

```mermaid
sequenceDiagram
    participant A as Caller
    participant S as Server
    participant B as Receiver
    B->>B: getUserMedia + create peer + add tracks
    B->>S: call:accept {callId}
    S->>S: ring -> connecting, persist
    S-->>A: call:accepted {callId}
    A->>A: getUserMedia + create peer
    A->>S: webrtc:offer {callId,sdp}
    S-->>B: webrtc:offer {callId,sdp,from}
    B->>B: setRemoteDescription + createAnswer
    B->>S: webrtc:answer {callId,sdp}
    S-->>A: webrtc:answer {callId,sdp,from}
    A-->>S: webrtc:ice
    B-->>S: webrtc:ice
    S-->>A: webrtc:ice
    S-->>B: webrtc:ice
    A->>S: call:connected
    S->>S: connected + answeredAt
    S-->>A: call:connected
    S-->>B: call:connected
```

### 6.3 End paths

| Event | Server behavior | Client behavior |
|---|---|---|
| `call:end` | Validate participant, persist ended, clear registry/timers, emit `call:ended` | Stop tracks, close peer, clear UI |
| `call:reject` | Receiver-only, persist rejected, emit `call:rejected` | Cleanup |
| Ring timeout | Persist missed, emit `call:missed` | Cleanup + toast |
| Connect timeout | Persist failed, emit `call:failed` | Cleanup + toast |
| Socket disconnect | End with reason `disconnected`, notify other user | Cleanup |
| Page unload | Best-effort `call:end`; stop local media | — |

## 7. Security Model

1. **Transport auth:** Socket.IO handshake requires the `accessToken` cookie; JWT is verified server-side. Client-supplied user IDs are ignored.
2. **Call authorization:** caller/receiver must be friends.
3. **Participant authorization:** every call event is checked against the call’s caller/receiver.
4. **Direction checks:** only the caller sends offers; only the receiver sends answers.
5. **State checks:** offers/answers/ICE accepted only while connecting/connected.
6. **Validation:** call ID, type, SDP shape, candidate shape, receiver ObjectId.
7. **Abuse limits:** per-socket signaling event budget (200 events / 10s).
8. **Persistence minimization:** no SDP/ICE stored; only lifecycle metadata.
9. **Failure handling:** unknown errors are not surfaced verbatim to clients.

### Remaining security work

- Per-user call-start throttling beyond the signaling budget.
- Presence/online checks.
- TURN credential rotation (short-lived credentials).
- Audit logging for moderation.

## 8. NAT Traversal

### Required configuration

```txt
STUN_URL=stun:stun.l.google.com:19302
TURN_URL=turn:your-host:3478?transport=udp,turn:your-host:3478?transport=tcp
TURN_USERNAME=...
TURN_CREDENTIAL=...
```

- STUN alone is not sufficient for symmetric NAT, corporate firewalls, or some mobile networks.
- TURN relays media when direct connectivity fails.
- The client fetches ICE configuration from `GET /api/call/ice` and caches it for the session.
- For production, prefer short-lived TURN credentials returned by the backend rather than static credentials.

## 9. Reliability Strategy

| Condition | Behavior |
|---|---|
| ICE candidate before remote description | Queued and flushed after `setRemoteDescription` |
| `connectionState = disconnected` | Show reconnecting; `restartIce()` after ~2.5s |
| `connectionState = failed` | Show failure; user can end |
| Socket disconnect | End call and notify peer |
| Page unload | Best-effort end + local cleanup |
| Missing media permission | Specific error, reject/end the call |
| Duplicate call | Server rejects as busy |
| Simultaneous calls | First registry claim wins; second is busy |
| Offline receiver | Rings until timeout → missed |

## 10. Scaling

Current design is single-instance. For multiple backend instances:

1. Add `@socket.io/redis-adapter` so rooms span instances.
2. Move the call registry to Redis (or a shared store) with atomic user reservation.
3. Ensure sticky sessions if WebSocket-only transport is not used.
4. Keep TURN independent and horizontally scalable.
5. Add a shared presence store for online checks.

Do not run multiple instances with the current in-memory registry: two users could be routed to different instances and never see each other’s signaling.

## 11. Migration Notes

The old files were replaced:

- `Audio_Video.jsx` → `CallProvider` + `CallOverlay`.
- `useWebRtc.jsx` → peer/media logic in `CallProvider`.
- `CallPopup.jsx` → `CallOverlay`.
- `App.jsx` call state/handlers → `CallProvider`.
- `/web` route → removed.
- `auth: { userId }` socket handshake → cookie-authenticated handshake.

Any future AI agent must not reintroduce client-supplied socket identity or a second call state owner.
