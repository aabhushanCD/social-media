# Calling Issues and Root Causes

> This register documents the original defects, their root causes, and their current status after the calling rewrite.
> Status: **Fixed**, **Mitigated**, **Remaining**, **Out of scope**.

## 1. Critical Issues

| ID | Original issue | Root cause | Resolution | Status |
|---|---|---|---|---|
| CALL-001 | Socket identity was client-asserted | `socket.handshake.auth.userId` was trusted; no JWT/cookie verification | `socketIo.ts` now verifies the `accessToken` cookie and stores the derived `userId` in `socket.data` | Fixed |
| CALL-002 | Any socket could signal any user | Signaling handlers relayed to any `receiverId` without participant checks | `call.service.ts` validates participants, friendship, call state, and event direction | Fixed |
| CALL-003 | Incoming call event mismatch | Server emitted `incoming-call`; `Audio_Video` listened for `call-user` | Old component removed; provider listens to `call:incoming` | Fixed |
| CALL-004 | Receiver never mounted media after accept | `App` only navigated to `/messanger`; no media component was mounted | Global `CallOverlay` and `CallProvider` own the active call for both sides | Fixed |
| CALL-005 | Caller cancellation did nothing | `App` emitted `call-ended`, but the server only listened for `end` | Single `call:end` event handled by the server and both clients | Fixed |
| CALL-006 | No call session identity | Events used only user IDs; no `callId` | UUID `callId` is created server-side and included in every event | Fixed |
| CALL-007 | No server call state, busy, timeout, or missed handling | Signaling was a blind relay; no registry/timers | `call.registry.ts` + `call.service.ts` own state, busy checks, and timeouts | Fixed |

## 2. High-Severity Issues

| ID | Original issue | Root cause | Resolution | Status |
|---|---|---|---|---|
| CALL-008 | Call state split across `App`, `ChatBox`, `Audio_Video`, `useWebRTC` | No single owner | `CallProvider` is the single call state/media/peer owner | Fixed |
| CALL-009 | Peer created on every render; closed ref never recreated; duplicate tracks | `useRef(new RTCPeerConnection(...))`; no lifecycle guard | `usePeerConnection` logic inside `CallProvider` creates one peer per call; `cleanupCall` resets it | Fixed |
| CALL-010 | No TURN and no ICE recovery | Only Google STUN; no restart logic | ICE servers come from `/api/call/ice`; `disconnected` triggers `restartIce()` after a grace period | Mitigated (TURN must be configured) |
| CALL-011 | ICE candidates could arrive before remote description | Direct `addIceCandidate` without queue | Candidates are queued and flushed after `setRemoteDescription` | Fixed |
| CALL-012 | Duplicate/leaky event listeners | `App` and `Audio_Video` both subscribed; `.off(event)` removed all handlers | One subscription set in `CallProvider`; cleanup removes named handlers | Fixed |
| CALL-013 | No audio-only calling; Phone icon inert | `getUserMedia` always requested video+audio | Audio calls use `{audio:true,video:false}`; ChatBox Phone button starts audio calls | Fixed |
| CALL-014 | No mute, camera toggle, device selection, or speaker control | No track-control layer | Mute/camera toggle and camera switching implemented; output routing uses `setSinkId` with a speaker/earpiece toggle where exposed; microphone selection remains missing | Partially fixed |
| CALL-015 | No media/permission error handling | `getUserMedia` errors were unhandled | Errors are mapped (`NotAllowedError`, `NotFoundError`, etc.) and shown to the user | Fixed |
| CALL-016 | No cleanup on refresh/close/disconnect | No unload hooks; server only logged disconnect | `pagehide`/`beforeunload` best-effort end; server disconnect handler ends the call; local tracks/peer are stopped | Fixed |
| CALL-017 | No simultaneous-call handling | No per-user ownership | Registry reserves both users; second call is rejected as busy | Fixed |
| CALL-018 | `/web` route was broken | Mounted `Audio_Video` without required props | Route and old component removed | Fixed |
| CALL-019 | No call persistence/history | No call model | `calls` collection + `/api/call/history` added | Partially fixed (no UI yet) |
| CALL-020 | No timeout, ringtone, or missed-call feedback | No timers/ringtone | 35s ringing timeout, 25s connect timeout, oscillator ringtone, missed/failed toasts | Fixed |
| CALL-021 | `alert`/`confirm`, no accessible errors | Direct browser dialogs | Global accessible call dialog/overlay with buttons and labels | Fixed |
| CALL-022 | Overlay/layout issue | `absolute` call container without positioned parent | Full-screen fixed overlay | Fixed |
| CALL-023 | No signaling validation/rate limits | Payloads relayed directly | Call ID/type/SDP/candidate validation + per-socket event rate limit | Fixed (basic) |
| CALL-024 | No call observability | Only `console.log` | Basic server logging added; structured metrics/correlation IDs remain missing | Partially fixed |
| CALL-025 | No tests/CI verification | No test tooling | 38 backend call/message/post/settings tests and 19 frontend helper tests added; CI runs them. Frontend component/socket-integration/browser tests remain. | Partial |

## 3. Additional Issues Found During Implementation

| ID | Issue | Root cause | Resolution | Status |
|---|---|---|---|---|
| CALL-026 | Call could be started by a non-friend | No call authorization policy | `friendService.areFriends` enforced in `startCall` | Fixed |
| CALL-027 | Call was not tied to the chat’s selected user | ChatBox only toggled local UI | ChatBox now calls `startCall({ user, type })` with the selected friend | Fixed |
| CALL-028 | Receiver could miss the offer before its peer existed | Accept did not prepare the peer first | Receiver acquires media/creates peer before emitting `call:accept` | Fixed |
| CALL-029 | Call could remain ringing forever for offline users | No offline/busy/timeout model | Ringing timeout produces `missed`; registry rejects busy users | Mitigated |
| CALL-030 | No call record for diagnostics | No persistence | Status/timestamps/reason persisted in `calls` | Fixed |

## 4. Root-Cause Clusters

1. **No server-authoritative call session.** The old system used transient socket events with no call identity or state. Fixed by the call registry/service and `callId`.
2. **No single client call owner.** State was split across routing, chat, and media components. Fixed by `CallProvider`.
3. **No media/peer abstraction.** Constraints, tracks, and peer lifecycle were hard-coded in one hook. Fixed with media/peer handling in the provider.
4. **No NAT traversal strategy.** STUN-only is insufficient. Mitigated with configurable ICE servers; TURN still needs deployment.
5. **No lifecycle protocol.** Missing timeout, busy, missed, reconnection, and cleanup. Fixed for the main happy path; full reconnection/resync remains limited.
6. **No verification layer.** 38 backend call/message/post/settings tests and 19 frontend helper tests now cover the core state machine, validation, busy, authorization, output selection, call history, message deletion, post likes, and preview formatting; frontend component/socket/E2E coverage remains.

## 5. Remaining Risks

| Risk | Severity | Notes |
|---|---|---|
| TURN not provided by default | High | Calls can fail on restrictive networks until `TURN_*` is configured |
| In-memory registry only | High for scale | Multi-instance backend would split active calls; needs Redis or single-instance deployment |
| Partial automated tests | High | Backend and helper unit tests exist; socket/media/E2E regressions are not caught by CI |
| Socket disconnect ends call | Medium | No full call-state resync after reconnect |
| Inline call history only | Low/Medium | `ChatBox` shows terminal call rows; a dedicated history page/list is still missing |
| No microphone selector | Medium | Users cannot choose an input device; output routing is available only where the browser exposes it |
| Ringtone autoplay may be blocked | Low | Dialog still appears; user may not hear a ring |
| Offline receiver rings until timeout | Low/Medium | No presence check |
| No call metrics/alerting | Medium | Only server logs |
| Unbounded history | Low | No retention policy |

## 6. Status Summary

| Status | Count | Items |
|---|---:|---|
| Fixed | 20 | Authentication, identity, lifecycle, state ownership, peer/media handling, event cleanup, timeout, busy, UI replacement, validation, persistence |
| Partially fixed / Mitigated | 7 | TURN, audio devices, dedicated history page, observability, offline handling, reconnection, automated test coverage |
| Remaining | 0 | — |
| Out of scope | — | Group calls, screen sharing, recording, E2EE |
