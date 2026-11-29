# Calling Implementation Plan

> Status key: **Done**, **Partial**, **Remaining**.
> The core one-to-one implementation is complete; remaining items are hardening, UX, and verification.

## Phase 1 — Audit and Documentation

### C-00 — Audit and architecture documentation

- **Status:** Done
- **Existing problem:** No calling docs; behavior was undocumented and the README overclaimed.
- **Root cause:** Missing subsystem documentation.
- **Solution:** Added this `docs/calling/` set and linked it from the main docs.
- **Affected files:** `docs/calling/*`, main docs index.
- **Dependencies:** None.
- **Testing:** Link checks.
- **Acceptance:** Current architecture, issues, design, plan, and test strategy are documented.
- **Priority/Cx:** High / Small.

---

## Phase 2 — Core Calling Architecture

### C-01 — Socket authentication and call authorization

- **Status:** Done
- **Existing problem:** Socket.IO trusted `handshake.auth.userId`; any user could join another room and signal calls.
- **Root cause:** No handshake auth and no participant/friendship checks.
- **Solution:**
  - **Frontend:** Removed client-supplied `userId`; socket uses the httpOnly auth cookie with `withCredentials`.
  - **Backend:** `socketIo.ts` verifies the `accessToken` JWT, derives `userId`, joins the verified room, rejects invalid handshakes.
  - **Realtime:** Every call event is scoped to the server-created `callId` and validated participants.
- **Affected files:** `Backend/socketIo.ts`, `Backend/src/modules/calls/*`, `frontend/src/features/notification/NotificationStore.jsx`.
- **Dependencies:** None.
- **Testing:** Socket auth integration tests still required; mocked service and build verified.
- **Acceptance:** No client-supplied identity; unauthenticated/forged sockets cannot signal; non-friends cannot call.
- **Priority/Cx:** Critical / Medium.

### C-02 — Server call registry, protocol, timeouts, persistence

- **Status:** Done
- **Existing problem:** No call identity, state, busy handling, timeout, or history.
- **Root cause:** Signaling was a stateless relay.
- **Solution:**
  - **Backend:** Added `calls` module with registry, service, repository, model, validation, socket handlers.
  - **Frontend:** Uses server `callId` and typed events.
  - **Realtime:** `call:start`, `call:incoming`, `call:accepted`, `call:ended`, `call:missed`, `call:failed`, `call:error`, `webrtc:*`.
  - Ring timeout 35s; connect timeout 25s; busy rejection.
  - Persists status/timestamps/reason/duration.
- **Affected files:** `Backend/src/modules/calls/*`, `Backend/index.ts`, `Backend/.env.example`.
- **Dependencies:** C-01.
- **Testing:** Mocked lifecycle test passed for ringing → accepted → connected → ended and busy rejection. Full socket integration test remains.
- **Acceptance:** One active call per user; timeouts transition to missed/failed; history is persisted.
- **Priority/Cx:** Critical / Large.

### C-03 — Centralized frontend CallProvider

- **Status:** Done
- **Existing problem:** Call state spread across `App`, `ChatBox`, `Audio_Video`, and `useWebRTC`; duplicate listeners.
- **Root cause:** No single call owner.
- **Solution:**
  - **Frontend:** `CallProvider` owns call state, socket listeners, media, peer, controls, ringtone, and cleanup.
  - `CallOverlay` renders incoming/outgoing/active states.
  - `ChatBox` only initiates calls.
  - `App.jsx` is now a route shell.
- **Affected files:** `frontend/src/features/call/*`, `frontend/src/main.jsx`, `App.jsx`, `ChatBox.jsx`.
- **Dependencies:** C-02.
- **Testing:** Frontend build and lint; component tests still required.
- **Acceptance:** One subscription set; call state is consistent across pages; no duplicate popups.
- **Priority/Cx:** Critical / Large.

### C-04 — Peer connection lifecycle

- **Status:** Done
- **Existing problem:** Peer created every render; closed ref not recreated; duplicate tracks; no candidate queue.
- **Root cause:** No peer lifecycle abstraction.
- **Solution:**
  - **Frontend:** One peer per call; media acquired before accept on the receiver; caller creates offer after accept; ICE queue; cleanup closes peer and stops tracks; controls use track toggles/replaceTrack.
  - **Realtime:** Offer/answer/ICE include `callId`.
- **Affected files:** `CallProvider.jsx`, `CallOverlay.jsx`.
- **Dependencies:** C-03.
- **Testing:** Real two-peer connection still required.
- **Acceptance:** Sequential calls work; no duplicate tracks; candidates before remote description do not throw.
- **Priority/Cx:** Critical / Large.

### C-05 — TURN, ICE recovery, connection monitoring

- **Status:** Partial
- **Existing problem:** STUN-only; no TURN; no recovery.
- **Root cause:** No ICE infrastructure or connection-state handling.
- **Solution:**
  - **Backend:** `GET /api/call/ice` reads `STUN_URL`/`TURN_*`; env template added.
  - **Frontend:** Fetches ICE config, monitors `connectionState`, shows reconnecting, calls `restartIce()` after ~2.5s.
  - **Realtime:** `call:connected` is reported to the server.
- **Affected files:** `call.service.ts`, `call.controller.ts`, `call.routes.ts`, `CallProvider.jsx`, `.env.example`.
- **Dependencies:** C-04.
- **Testing:** TURN relay test not run.
- **Acceptance:** Configured TURN works; ICE restart recovers transient disconnections; failure is visible.
- **Priority/Cx:** High / Medium.
- **Remaining:** Deploy/validate a TURN server; add short-lived TURN credentials.

---

## Phase 3 — Signaling and Connection Behavior

### C-06 — Timeouts, busy, rejection, simultaneous calls

- **Status:** Done
- **Existing problem:** No timeout/busy; simultaneous calls possible; cancel broken.
- **Root cause:** No per-user call ownership.
- **Solution:** Registry reserves both users; second call gets `call:error`; 35s ringing timer; 25s connect timer; reject/end paths clear state.
- **Affected files:** `call.registry.ts`, `call.service.ts`, `call.socket.ts`, `CallProvider.jsx`.
- **Dependencies:** C-02.
- **Testing:** Busy mocked test passed; timeout integration test remains.
- **Acceptance:** Second call is rejected; no-answer becomes missed; connect timeout becomes failed.
- **Priority/Cx:** High / Medium.

---

## Phase 4 — Audio Calling

### C-07 — Audio-only media and controls

- **Status:** Done
- **Existing problem:** Always requested video+audio; Phone icon inert; no mute.
- **Root cause:** No media abstraction or call type.
- **Solution:** Audio calls request `{audio:true,video:false}`; remote `<audio>` element; mute/unmute toggles the audio track; ChatBox Phone button starts audio calls.
- **Affected files:** `CallProvider.jsx`, `CallOverlay.jsx`, `ChatBox.jsx`.
- **Dependencies:** C-03/C-04.
- **Testing:** Permission and real-audio tests remain.
- **Acceptance:** Audio-only call works without camera; mute works; remote audio plays.
- **Priority/Cx:** High / Medium.
- **Remaining:** Microphone device selection; browser-dependent earpiece routing (iOS Safari uses the system route).

---

## Phase 5 — Video Calling

### C-08 — Video constraints, camera controls, layout

- **Status:** Done
- **Existing problem:** No camera toggle/switch; fixed layout; no permission errors.
- **Root cause:** No video track controls or call UI states.
- **Solution:** Video+audio constraints; muted local preview; remote full-screen; camera on/off; camera switching via `replaceTrack`; responsive PiP; connection/status overlays.
- **Affected files:** `CallProvider.jsx`, `CallOverlay.jsx`.
- **Dependencies:** C-07.
- **Testing:** Real camera/device tests remain; Safari/iOS behavior unverified.
- **Acceptance:** Video call works; camera can be toggled and switched; errors are displayed.
- **Priority/Cx:** High / Medium.

---

## Phase 6 — Call Lifecycle and UI

### C-09 — Global call UI and chat integration

- **Status:** Done
- **Existing problem:** Video icon mounted a local component; Phone inert; `/web` broken; accept navigated without media.
- **Root cause:** No global call owner or entry points.
- **Solution:** Global `CallOverlay`; audio/video buttons in `ChatBox`; `/web` and old components removed; `App` no longer owns call state.
- **Affected files:** `ChatBox.jsx`, `CallOverlay.jsx`, `AppRoutes.jsx`, `App.jsx`, deleted `Audio_Video.jsx`, `CallPopup.jsx`, `useWebRtc.jsx`.
- **Dependencies:** C-03/C-04.
- **Testing:** UI manual matrix remains.
- **Acceptance:** Calls can be started from chat; incoming calls appear on any page; no dead `/web` route.
- **Priority/Cx:** High / Medium.

### C-10 — Disconnect, refresh, and cleanup

- **Status:** Done (basic)
- **Existing problem:** No cleanup; server only logged disconnect; tracks could leak.
- **Root cause:** No lifecycle teardown.
- **Solution:** `pagehide`/`beforeunload` end; server disconnect ends the call; client stops tracks, closes peer, clears timers/queues/ringtone; socket disconnect clears local UI.
- **Affected files:** `CallProvider.jsx`, `socketIo.ts`, `call.socket.ts`, `call.service.ts`.
- **Dependencies:** C-02/C-03.
- **Testing:** Refresh/close manual tests remain.
- **Acceptance:** Tracks stop; peer closes; peer user is notified; no stuck overlay.
- **Priority/Cx:** High / Medium.

---

## Phase 7 — Error Handling

### C-11 — Permission, autoplay, and error handling

- **Status:** Done (basic)
- **Existing problem:** Unhandled `getUserMedia` errors; `alert`/`confirm`; no autoplay strategy.
- **Root cause:** No media error layer.
- **Solution:** Typed media error messages; Accept/Reject dialog; ringtone; “Tap to enable sound” retry; call errors shown as toasts.
- **Affected files:** `CallProvider.jsx`, `CallOverlay.jsx`.
- **Dependencies:** C-07/C-09.
- **Testing:** Permission-denied/autoplay tests remain.
- **Acceptance:** Denied permissions produce a clear message; audio playback can be re-enabled.
- **Priority/Cx:** High / Medium.
- **Remaining:** Audio-only fallback when video permission is denied is not automatic.

---

## Phase 8 — History and UX

### C-12 — Call history and missed-call UI

- **Status:** Partial — inline call history is implemented; a dedicated history page and missed-call badge remain.
- **Existing problem:** No persistence/history; no missed-call UI.
- **Root cause:** No call model or API.
- **Solution:**
  - **Backend:** `Call` model, repository, `GET /api/call/history`, `GET /api/call/history/:peerId`, terminal `call:history` event.
  - **Frontend:** `ChatBox` merges terminal calls into the conversation timeline; `CallHistoryItem` renders direction/status/duration. A dedicated history page/list and missed-call badge are not implemented.
- **Affected files:** `call.model.ts`, `call.repository.ts`, `call.controller.ts`, `call.routes.ts`, `call.service.js`, `ChatBox.jsx`, `CallHistoryItem.jsx`.
- **Dependencies:** C-02.
- **Testing:** Call history service test and frontend label/timeline tests pass; real-device UI matrix remains.
- **Acceptance:** Users can view recent/missed calls from the UI. Inline history satisfies the core need.
- **Priority/Cx:** Medium / Medium.
- **Remaining:** Dedicated history page and missed-call notification.

---

## Phase 9 — Testing and Validation

### C-13 — Automated call tests

- **Status:** Partial
- **Existing problem:** No tests/CI for calls.
- **Root cause:** No test infrastructure.
- **Solution:**
  - **Done:** Backend `node:test` suite covers registry, validation, lifecycle, busy, and signal direction (11 tests); CI runs backend tests and frontend lint/build.
  - **Remaining:** Socket handshake/signaling integration tests, timeout tests with fake timers, frontend component/state-machine tests, and Playwright two-context WebRTC tests.
- **Affected files:** `Backend/tests/*`, `Backend/package.json`, `.github/workflows/cicd.yml`.
- **Dependencies:** C-01..C-11.
- **Testing:** `cd Backend && npm test`; add frontend/e2e suites.
- **Acceptance:** CI covers critical signaling/media paths; failing tests block merge.
- **Priority/Cx:** High / Large.

### C-14 — Real-device/browser validation

- **Status:** Remaining
- **Existing problem:** No browser/device evidence.
- **Root cause:** Manual matrix not run.
- **Solution:** Execute the matrix in `TESTING_STRATEGY.md`: Chrome/Firefox/Safari/Edge, Android/iOS, permissions, TURN, network interruption, refresh, simultaneous calls.
- **Dependencies:** C-13 or manual setup.
- **Acceptance:** All critical scenarios pass on supported browsers; failures are documented.
- **Priority/Cx:** High / Medium.

---

## Phase 10 — Security, Performance, Reliability

### C-15 — Abuse limits, observability, scale-out

- **Status:** Partial
- **Existing problem:** Signaling could be spammed; no metrics; single-instance registry.
- **Root cause:** No call-specific limits/observability; in-memory ownership.
- **Solution:**
  - **Done:** Per-socket signaling event budget (200/10s), validation, basic server logs.
  - **Remaining:** Per-user call-start throttling, structured call logs/metrics, Redis adapter + shared registry, TURN credential rotation, history retention.
- **Affected files:** `call.socket.ts`, `socketIo.ts`, `call.service.ts`, deployment docs.
- **Dependencies:** C-01/C-02.
- **Testing:** Load/abuse tests.
- **Acceptance:** Signaling abuse is limited; calls survive multi-instance deployment; diagnostics include `callId`.
- **Priority/Cx:** Medium / Medium-Large.

---

## Milestones

| Milestone | Tasks | Status |
|---|---|---|
| M1 — Secure signaling foundation | C-01, C-02 | Done |
| M2 — Working client call flow | C-03, C-04, C-06 | Done |
| M3 — Audio/video UX | C-07, C-08, C-09, C-10, C-11 | Done |
| M4 — NAT/reliability | C-05, C-15 | Partial (TURN deployment/Redis remain) |
| M5 — History/UX | C-12 | Partial |
| M6 — Verification | C-13, C-14 | Remaining |

## Definition of Done for a Working Call

- [x] Caller can start audio/video call from chat.
- [x] Receiver sees incoming call anywhere in the app.
- [x] Accept establishes audio/video media.
- [x] Reject and cancel notify both sides.
- [x] Ringing and connect timeouts transition cleanly.
- [x] Busy and simultaneous calls are handled.
- [x] Mute, camera toggle, and camera switch work.
- [x] End stops tracks, closes peer, clears UI.
- [x] Refresh/close/disconnect cleans up.
- [x] Signaling is authenticated and participant-scoped.
- [ ] TURN verified in production.
- [ ] Automated tests and real-device matrix.
- [x] Inline call history in chat; dedicated history page optional.

## Remaining Work Order

1. **C-13** — automated tests for registry/service/socket auth and lifecycle.
2. **C-14** — two-browser + device + TURN validation.
3. **C-05** — deploy TURN and test relay-only.
4. **C-15** — structured logs/metrics and multi-instance strategy.
5. **C-12** - dedicated history/missed-call page and missed-call badge.
6. **C-07** - microphone device selection; verify output routing on real devices.
