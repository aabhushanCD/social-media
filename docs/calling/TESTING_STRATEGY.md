# Calling Testing Strategy

> Backend call/message/post/settings unit tests (38) and frontend audio-output/timeline/preview helper tests (19) now exist. Frontend component, socket-integration, and browser/WebRTC tests are still missing. This document defines the required coverage and the manual matrix that must be executed before calling is considered production-ready.

## 1. Current Verification Status

### Passed

- `cd Backend && npm run typecheck`
- `cd Backend && npm run build`
- `cd Backend && npm test` - 38 backend unit tests pass
- `cd frontend && npm run lint` (0 errors; warnings remain)
- `cd frontend && npm run build`
- Mocked service lifecycle check:
  - start → `call:ringing` + `call:incoming`
  - accept → `call:accepted`
  - connected → `call:connected`
  - end → `call:ended`
  - second call between busy users is rejected
- Repo documentation link checks (manual).

### Configured but not yet run

- GitHub Actions workflow: backend install/typecheck/build/test and frontend install/lint/build.

### Not yet verified

- Real two-browser media connection.
- TURN relay.
- Real microphone/camera permission flows.
- Mobile Safari/Android.
- Refresh/close/disconnect behavior in a browser.
- Call history endpoint against a real database.
- Chat/notification regression with the new socket authentication.
- Multi-instance deployment.

## 2. Test Layers

### 2.1 Unit tests — backend

Targets:

- `call.registry.ts`
  - reserves caller and receiver;
  - rejects a second call for either user;
  - `finish` releases both users;
  - status transitions.
- `call.service.ts`
  - self-call rejection;
  - non-friend rejection;
  - unknown receiver rejection;
  - accept/reject authorization;
  - end authorization;
  - offer only from caller;
  - answer only from receiver;
  - ICE allowed from both;
  - ringing timeout → missed;
  - connect timeout → failed;
  - duration computation.
- `call.validation.ts`
  - missing/empty call id;
  - invalid type;
  - invalid receiver ObjectId;
  - invalid SDP/candidate shape.
- `socketIo` cookie/JWT parsing helper (extract to a testable function if needed).

### 2.2 Unit tests — frontend

Targets:

- `CallProvider` state transitions:
  - idle → outgoing-ringing;
  - idle → incoming-ringing;
  - accept → connecting;
  - accepted → offer;
  - offer → answer;
  - connected/reconnecting/failed;
  - reject/missed/end → cleanup.
- Media constraint builder:
  - audio uses `{audio:true, video:false}`;
  - video uses audio+video.
- Mute/camera toggles.
- Audio-output helpers: classification, speaker/earpiece selection, fallback to system default.
- Output preference persistence and invalid-device recovery.
- Error mapping for permission/device errors.
- `CallOverlay` rendering for incoming/outgoing/active states.

Mock `navigator.mediaDevices`, `RTCPeerConnection`, `RTCSessionDescription`, `RTCIceCandidate`, and the socket.

Frontend audio-output helpers are covered by `cd frontend && npm test` (Node test runner, no DOM required). Component/browser tests remain pending.

### 2.3 Integration tests — signaling

Use a real Socket.IO server with `socket.io-client` and a test database (or mocked call repository):

- valid cookie connects; missing/invalid cookie is rejected;
- client-supplied `auth.userId` is ignored;
- caller and receiver receive the correct start events;
- accept/reject/end only work for participants;
- offer from receiver is rejected;
- answer from caller is rejected;
- ICE candidates are relayed only to the other participant;
- busy call is rejected;
- ring timeout emits missed;
- connect timeout emits failed;
- disconnect ends the call and notifies the peer;
- rate limit returns `call:error` after the budget.

### 2.4 WebRTC integration tests

Use Playwright with two browser contexts and fake media:

```txt
--use-fake-ui-for-media-stream
--use-fake-device-for-media-stream
```

Scenarios:

- audio call connects and remote audio track arrives;
- video call connects and both video tracks arrive;
- ICE candidate before remote description does not throw;
- `restartIce()` recovers a simulated interruption;
- sequential calls do not reuse a closed peer;
- TURN-only mode (`iceTransportPolicy: "relay"`) connects.

### 2.5 End-to-end

Two authenticated users in separate contexts:

1. User A starts an audio call from the chat.
2. User B receives the incoming dialog on a different page.
3. Accept → both show active call.
4. Mute → track disabled.
5. End → both clean up.
6. Repeat for video, camera toggle, camera switch.
7. Reject, timeout, busy, simultaneous calls.
8. Refresh/close during ringing and while connected.

## 3. Manual Test Matrix

### Environments

| Environment | Required |
|---|---|
| Desktop Chrome | Two profiles or one normal + one incognito |
| Desktop Firefox | Two contexts |
| Desktop Safari | macOS, two tabs/profiles |
| Edge | Smoke test |
| Android Chrome | Two devices or device + desktop |
| iOS Safari | Device + desktop |

### Permission cases

- Allow camera/microphone.
- Deny microphone.
- Deny camera for a video call.
- Dismiss the permission prompt.
- Device already in use by another app.
- No camera/microphone present.
- Permission changed while in a call.

Expected: clear message, no stuck call, peer notified if the call cannot proceed.

### Network cases

- Same LAN.
- Different networks.
- Mobile hotspot.
- VPN.
- Corporate firewall.
- Wi-Fi off/on during call.
- Browser offline/online.
- Sleep/wake.

Expected: reconnecting state, ICE restart, or a clean failure/ended state.

### Call lifecycle cases

- Caller cancels while ringing.
- Receiver rejects.
- Receiver does not answer (35s timeout).
- Receiver is offline.
- Both users call each other.
- Caller is already in a call.
- Receiver is already in a call.
- End from caller.
- End from receiver.
- Refresh during ringing.
- Refresh during connected call.
- Close tab during call.
- Socket reconnect after a brief drop.

### Media cases

- Audio-only call.
- Video call.
- Mute/unmute.
- Camera off/on.
- Switch front/rear camera (mobile).
- Switch speaker/earpiece where the browser exposes both.
- Select a Bluetooth/headset output.
- Selected output disappears (unplug/disconnect) → falls back to default.
- Browser without `setSinkId` → system-controlled message, call still works.
- Call ends/rejects/misses → inline call row appears in the open chat on both sides.
- Inline call row shows direction, type, duration, and time.
- Remote audio playback blocked by autoplay policy → tap to enable.
- Local preview is muted (no echo).
- One track ends unexpectedly (camera unplugged).

## 4. Acceptance Criteria

Calling is considered production-ready only when:

- [ ] Two authenticated friends can complete an audio call on Chrome and Firefox.
- [ ] Two authenticated friends can complete a video call on Chrome and Firefox.
- [ ] Reject, cancel, timeout, busy, and end all notify both sides correctly.
- [ ] Simultaneous calls resolve to one active call.
- [ ] Denied permissions produce a clear error and no stuck UI.
- [ ] Refresh/close/disconnect stops tracks and notifies the peer.
- [ ] TURN relay works with a restrictive network profile.
- [ ] ICE restart recovers a temporary interruption.
- [ ] Chat and notifications still work with cookie-authenticated sockets.
- [ ] Automated signaling and lifecycle tests run in CI.
- [ ] No console errors or unhandled promise rejections during the flow.

## 5. Recommended Tooling

| Layer | Tool |
|---|---|
| Backend unit/integration | Vitest + Supertest + `socket.io-client` |
| Database | `mongodb-memory-server` or a dedicated test database |
| Frontend unit/component | Vitest + React Testing Library |
| Browser E2E | Playwright with fake media |
| CI | GitHub Actions per-app jobs |

Do not use production Cloudinary/SMTP/TURN credentials in tests.

## 6. Test Data

- Two accepted friends.
- One non-friend.
- One user with no friends.
- Two users with pending requests.
- Users with missing avatars/names (UI fallback).
- A third user for busy/simultaneous scenarios.

## 7. Regression Checklist

After calling changes, verify:

- [ ] Login/session still works.
- [ ] Socket chat messages arrive.
- [ ] Notifications arrive.
- [ ] Friend requests/accept still work.
- [ ] Calling a non-friend is rejected.
- [ ] Existing `/api/call/ice` and `/api/call/history` require auth.
- [ ] No secrets/credentials are logged.
- [ ] No uploaded media or `.env` files are committed.
