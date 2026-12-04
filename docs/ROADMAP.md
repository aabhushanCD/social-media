# Development Roadmap

> Prioritized from the verified audit in `docs/FEATURES.md` and `docs/TECHNICAL_DEBT.md`.
> Complexity: **S** ≈ ≤1 day, **M** ≈ 2–4 days, **L** ≈ 1–2 weeks for one experienced developer. Adjust for AI-agent overhead.
> Every task is intentionally scoped to be implementable and verifiable on its own.

## How to Use This Roadmap

1. Pick the highest-priority unblocked task.
2. Read `AGENTS.md`, `docs/CODEBASE_GUIDE.md`, and the task's affected files.
3. Create an implementation plan with explicit scope and non-goals.
4. Implement, verify, and update this roadmap's status.
5. Do not bundle unrelated tasks. If a task grows beyond its complexity estimate, split it.

Status markers: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked.

## Dependency Graph

```mermaid
flowchart TD
    P001[P0-01 CI baseline] --> all[All verification-dependent work]
    P002[P0-02 Socket auth] --> P008[P0-08 Authz audit]
    P002 --> P107[P1-07 Notifications]
    P002 --> P112[P1-12 Calls]
    P003[P0-03 Uploads] --> P109[P1-09 Profiles]
    P004[P0-04 Auth hardening] --> P009[P0-09 Rate limits]
    P101[P1-01 Validation/contract] --> P104[P1-04 Friends]
    P101 --> P105[P1-05 Privacy]
    P101 --> P110[P1-10 Settings]
    P102[P1-02 Indexes] --> P103[P1-03 Pagination]
    P103 --> P106[P1-06 Post detail]
    P104 --> P105
    P107 --> P203[P2-03 Typing/read]
    P108[P1-08 Search] --> P202[P2-02 Hashtags]
```

---

# P0 — Critical

## P0-01 — Establish verification baseline and fix CI

- **Priority:** P0
- **Complexity:** S
- **Status:** Done. CI runs format/lint/typecheck/test/build for both apps plus actionlint; `security.yml` adds CodeQL, Gitleaks, PR dependency review, and high-severity audits; Dependabot covers npm and Actions. The TypeScript migration is committed.
- **Description:** Replace the broken single-job workflow with per-app jobs; add a root `README`/docs verification section; ensure typecheck/lint/build/test commands run in the correct directories.
- **Reason:** The old workflow ran `npm ci` at the repository root, which has no `package.json`, so CI could never pass.
- **Expected outcome:** A pull request runs backend install → format → lint → typecheck → test → build and frontend install → format → lint → test → build, with security scans and a stable aggregate check.
- **Affected files/modules:** `.github/workflows/ci.yml`, `.github/workflows/security.yml`, `.github/dependabot.yml`, `Backend/package.json`, `frontend/package.json`, `docs/CI-CD.md`, `docs/DEVELOPMENT_GUIDELINES.md`, `README.md`.
- **Dependencies:** None.
- **Acceptance criteria:**
  1. CI has separate backend/frontend jobs with explicit `working-directory`.
  2. Backend `npm run typecheck`, `npm run build`, and `npm test` pass in CI.
  3. Frontend `npm run lint` and `npm run build` pass in CI.
  4. CI no longer invokes an undefined root `npm test`.
  5. The TypeScript migration is committed in its own commit/PR, not mixed with this workflow change.
- **Testing requirements:** Run the same commands locally; trigger the workflow on a branch and confirm green. Record the commands/results in the PR.

## P0-02 — Authenticate Socket.IO connections and authorize rooms/events

- **Priority:** P0
- **Complexity:** M
- **Status:** Done (cookie JWT handshake + participant-scoped call events). Socket integration tests remain.
- **Description:** Verify the access token during the Socket.IO handshake (cookie-based or a short-lived socket token), set `socket.data.userId` from the verified payload, reject unauthenticated connections, and validate that emitters/recipients are authorized. Remove reliance on `handshake.auth.userId`.
- **Reason:** The server currently lets any client join any user's room by supplying an arbitrary userId, exposing messages and notifications and allowing call-signal injection.
- **Expected outcome:** Only authenticated sessions connect; a client cannot join another user's room; message/call events carry server-derived identity; unauthorized events are rejected and logged.
- **Affected files/modules:** `Backend/socketIo.ts`, `Backend/src/shared/auth/verify-token.ts`, `Backend/src/config/env.ts`, `frontend/src/features/notification/NotificationStore.jsx` (cookie handshake/CORS), possibly a new `src/shared/realtime/socket-auth.ts`.
- **Dependencies:** P0-01 (for verification).
- **Acceptance criteria:**
  1. Connection without a valid cookie/token is refused with a clear error.
  2. `socket.data.userId` comes only from the verified token.
  3. Attempting to emit to another room as a different user is impossible or rejected.
  4. Existing message/notification flows still work for the authenticated user.
  5. No secrets are logged.
- **Testing requirements:** Integration tests with `socket.io-client`: valid cookie connects; no cookie fails; forged `auth.userId` is ignored/rejected; a user cannot receive another user's `newMessage`/`notification`. Manual two-browser check.

## P0-03 — Harden the media upload pipeline

- **Priority:** P0
- **Complexity:** M
- **Status:** Done (code + unit/route tests; live Cloudinary cleanup checks remain manual).
- **Description:** Add MIME/size allowlists and file-count limits to multer, validate extensions against MIME, clean up temp files on every failure path, normalize media types (`image`/`video`/`audio` or explicitly reject others), delete replaced profile avatars, and store enough metadata to delete message/comment media.
- **Reason:** Uploads currently accept anything, infer type from the extension, leak temp files, and can fail after a successful Cloudinary upload, leaving orphans. Invalid types can reach the Post enum.
- **Expected outcome:** Only supported image/video (and explicitly supported audio) files within size limits are accepted. Failed uploads leave no local or remote orphans. Post/comment/profile/message media is consistent and deletable.
- **Affected files/modules:** `Backend/src/middleware/multer.ts`, `Backend/src/util/cloudinary.ts`, `Backend/src/shared/media/media.service.ts`, `Backend/src/modules/posts/post.service.ts`, `comment.service.ts`, `Backend/src/modules/users/profile.service.ts`, `Backend/src/modules/messages/message.service.ts`, `Backend/.env.example`.
- **Dependencies:** P0-01.
- **Acceptance criteria:**
  1. Requests with disallowed MIME/extension or oversized files return 400 with a clear error.
  2. Per-route limits are explicit (e.g., image ≤ 10 MB, video ≤ 50 MB, max 10 post files) and configurable.
  3. Temp files are removed on Cloudinary failure and on validation failure.
  4. Post media `type` is always one of the schema enum values; unsupported docs are rejected before upload.
  5. Updating an avatar deletes the previous Cloudinary asset.
  6. Comment/message media stores `publicId`/`type` (or the feature explicitly documents that it cannot be deleted).
- **Testing requirements:** Unit tests for the file filter and media mapper; integration tests for valid/invalid uploads; manual verification of Cloudinary cleanup (or mocked Cloudinary in tests).

## P0-04 — Harden authentication and password recovery

- **Priority:** P0
- **Complexity:** M
- **Status:** Code complete; deployment pending. SMTP env configuration, hashed single-use tokens, email verification, verified email change, generic responses, `tokenVersion` revocation, auth throttling, frontend pages, and unit tests are implemented. A production SMTP provider/domain still must be configured, and existing users must run `npm run backfill:auth-email` before any verified-only policy.
- **Description:** Configure real SMTP via environment variables, replace Ethereal, make reset tokens single-use and revocable, add email verification and email change, return generic responses for reset/register/login, invalidate sessions on password change, and add auth-specific throttling.
- **Reason:** Password recovery does not work for real users, reveals registered emails, and allows token reuse. Auth endpoints are unthrottled.
- **Expected outcome:** A real user receives working verification/reset email; tokens expire/consume correctly; enumeration is no longer possible; password changes invalidate old sessions.
- **Affected files/modules:** `Backend/src/modules/auth/*`, `Backend/src/modules/users/user.model.ts`, `Backend/src/shared/auth/verify-token.ts`, `Backend/socketIo.ts`, `.env.example`, `Backend/scripts/backfill-auth-email.ts`, frontend auth/settings pages.
- **Dependencies:** P0-01; product decision on SMTP provider.
- **Acceptance criteria:**
  1. SMTP host/port/user/pass/from come from environment variables; no test-account creation.
  2. Reset request always returns the same 200 message whether or not the email exists.
  3. Reset token is single-use, expires, and is invalidated after use or password change.
  4. Login/register/reset failures use generic messages and correct status codes.
  5. Auth endpoints are rate limited (or P0-09 is completed in the same release).
  6. Existing access tokens are invalidated after a password change (token version/session strategy).
  7. Signup sends a verification link; verification/resend and verified email change work; existing users can be backfilled.
- **Testing requirements:** Unit tests cover unknown email, reused token, successful reset, verification reuse, and email-change confirmation with a mocked mailer. Add HTTP integration tests when an in-memory Mongo test harness exists.

## P0-05 — Fix realtime notification handling

- **Priority:** P0
- **Complexity:** S
- **Description:** Correct the popup state update, provide/define the message-notify setter, subscribe once at the provider level, update the unread badge from live events, and clean up all listeners.
- **Reason:** `Notification.jsx` turns array state into a boolean and then spreads it, throwing on every live notification. It also calls an undefined `setNewMessageNotification`, and the badge never updates after load.
- **Expected outcome:** Live like/comment notifications appear without errors; the badge updates; message notifications do not crash; listeners are removed on unmount.
- **Affected files/modules:** `frontend/src/features/notification/Notification.jsx`, `frontend/src/components/NavBar/NavNotification.jsx`, `frontend/src/features/notification/NotificationStore.jsx`, optionally `NotificationPage.jsx`.
- **Dependencies:** P0-02 for a trustworthy socket (UI fix can be developed independently).
- **Acceptance criteria:**
  1. No state is ever set to a boolean where an array is expected.
  2. A live `notification` event prepends exactly one item and increments the unread badge.
  3. A `newMessageNotify` event is handled safely (or the event is removed until a UI exists).
  4. All subscribed events are unsubscribed on cleanup.
  5. The notification page and popup use consistent read/unread logic.
- **Testing requirements:** Component test simulating socket events; manual test with two users liking/commenting.

## P0-06 — Complete or remove the post edit flow

- **Priority:** P0
- **Complexity:** S
- **Status:** Partial — the broken Edit action is hidden and the comment-input loading bug is fixed; the edit modal is still missing.
- **Description:** Either implement a working owner-only edit modal + API call and update the feed, or remove the Edit menu item until the feature is ready. Also fix the comment input's stuck loading state while in this area.
- **Reason:** The backend already supports updating content, but there is no edit UI. The edit action is now hidden instead of throwing.
- **Expected outcome:** No runtime error from the post menu; owners can edit content and see the update immediately; non-owners cannot edit; empty input is rejected.
- **Affected files/modules:** `frontend/src/features/post/components/Post/PostHead.jsx`, `frontend/src/features/post/components/Post/ToggleMenu` (actually `frontend/src/components/ToggleMenu.jsx`), `frontend/src/features/post/postService.js`, a new edit modal component, `frontend/src/features/comment/components/CommentInput.jsx`.
- **Dependencies:** P0-01.
- **Acceptance criteria:**
  1. Edit menu only appears for the post owner.
  2. Clicking Edit opens an editable form prefilled with the content.
  3. Saving calls `PUT /api/post/updatePost/:postId` and updates the feed card without a refresh.
  4. Empty content is rejected client- and server-side.
  5. Comment input resets its loading state on every path, including empty submission.
- **Testing requirements:** Component test for the menu/modal; API integration test for owner vs non-owner; manual verification.

## P0-07 — Repository and PII hygiene

- **Priority:** P0
- **Complexity:** S (L if history rewrite is approved)
- **Description:** Stop tracking uploaded media, add it to `.gitignore`, remove it from the current tree, and (with explicit approval) purge it from history. Sanitize README/deployment docs so no cloud identifiers or credentials are exposed.
- **Reason:** Real user uploads are committed under `Backend/public/uploads/`, causing privacy exposure and repository bloat. The README includes deployment/cloud identifiers that should be documented generically.
- **Expected outcome:** No uploads or secrets are tracked; only `.env.example` with empty values remains; documentation contains no real credentials.
- **Affected files/modules:** `Backend/.gitignore`, `Backend/public/uploads/*`, `README.md`, docs.
- **Dependencies:** User approval for history rewrite.
- **Acceptance criteria:**
  1. `git ls-files Backend/public/uploads` returns nothing.
  2. New uploads are ignored.
  3. No `.env` or credential values appear in tracked files/docs.
  4. README deployment notes use placeholders.
- **Testing requirements:** `git ls-files` and a secret scan; confirm the app still runs with an empty uploads directory.

## P0-08 — Authorization and PII exposure audit

- **Priority:** P0
- **Complexity:** M
- **Description:** Define an access matrix for users, posts, comments, messages, notifications, and profiles; enforce it server-side; remove unnecessary PII from list responses; decide and implement the messaging policy; protect single-post reads.
- **Reason:** Any authenticated user can read any single post, message any user, and retrieve other users' emails. Authorization is inconsistent across reads.
- **Expected outcome:** A documented, tested access matrix. PII is limited to what the UI needs. Messaging and single-post access follow an explicit product policy.
- **Affected files/modules:** `Backend/src/modules/posts/post.routes.ts` / `post.service.ts`, `messages/message.service.ts`, `friends/friend.repository.ts` / `friend.mapper.ts`, `users/user.repository.ts`, `docs/API.md`.
- **Dependencies:** P0-02; product decision on messaging and privacy.
- **Acceptance criteria:**
  1. Access matrix is documented.
  2. Email is removed from friend/user list responses unless explicitly required.
  3. Single-post access has a defined auth/privacy rule and tests.
  4. Messaging authorization matches the chosen policy (friends-only or open with controls).
  5. Two-user integration tests prove allowed/denied behavior.
- **Testing requirements:** Supertest-style tests with two users for each resource; no reliance on UI checks.

## P0-09 — Rate limiting, security headers, and request limits

- **Priority:** P0
- **Complexity:** S
- **Description:** Add global and route-class rate limits (auth, uploads, messages, search), helmet/security headers, explicit JSON/urlencoded body limits, and a documented CSRF decision for cookie auth.
- **Reason:** No abuse controls or security headers exist despite README claims. Cookie auth in production uses `SameSite=None`, increasing CSRF exposure.
- **Expected outcome:** Brute-force/spam is throttled; standard headers are present; oversized payloads are rejected; the CSRF approach is documented and implemented if needed.
- **Affected files/modules:** `Backend/index.ts`, new middleware under `Backend/src/middleware/`, `Backend/.env.example`, `docs/ARCHITECTURE.md`.
- **Dependencies:** P0-04.
- **Acceptance criteria:**
  1. Rate limits are configurable per environment and return 429 with a clear body.
  2. Helmet is enabled with a documented CSP decision.
  3. Body size limits are explicit and tested.
  4. CSRF strategy (token or documented same-site/origin strategy) is in place.
  5. Limits do not break normal UI flows in manual testing.
- **Testing requirements:** Integration tests for 429 behavior (and a bypass-free happy path); manual smoke test.

---

# P1 — Essential Functionality and Architecture

## P1-01 — Add a validation layer and unify the API contract

- **Priority:** P1
- **Complexity:** L
- **Description:** Introduce schema validation for request bodies/params/queries, standardize the success/error envelope and status codes, and add explicit DTO mappers for responses.
- **Reason:** Manual validation is inconsistent; clients must handle multiple shapes; raw Mongoose docs leak fields.
- **Expected outcome:** Every endpoint validates input declaratively; responses follow a documented envelope; no raw model documents are returned.
- **Affected files:** `Backend/src/shared/validation/*`, all controllers/routes, `docs/API.md`.
- **Dependencies:** P0-01, P0-08.
- **Acceptance criteria:** All endpoints have schemas; malformed input returns 400 consistently; response shapes documented and tested; no route returns `password` or internal fields.
- **Testing:** Table-driven validation tests; contract tests for representative endpoints.

## P1-02 — Add indexes and optimize hot queries

- **Priority:** P1
- **Complexity:** M
- **Description:** Add documented indexes for feed, profile posts, comments, notifications, and conversations; use `.lean()` where safe; remove unnecessary counts; measure with explain plans.
- **Reason:** Collections lack indexes on the most common filters/sorts.
- **Expected outcome:** Query plans use indexes; feed/profile/notification queries remain fast as data grows.
- **Affected files:** `post.model.ts`, `comment.model.ts`, `notification.model.ts`, `message.model.ts`, repositories, `docs/DATABASE.md`.
- **Dependencies:** P1-03 for pagination shape.
- **Acceptance criteria:** Index list documented; explain plans show IXSCAN for hot queries; no redundant indexes; migration/creation procedure documented.
- **Testing:** Seed a representative dataset; record before/after plans.

## P1-03 — Standardize pagination

- **Priority:** P1
- **Complexity:** L
- **Description:** Define a pagination convention (cursor for feeds/messages, offset for admin lists), implement it for feed, comments, messages, notifications, and user lists, and return a consistent page envelope.
- **Reason:** Only the feed paginates; comments/messages/notifications load everything; skip pagination degrades.
- **Expected outcome:** All list endpoints accept page/limit or cursor and return `nextCursor`/`hasMore`; frontend consumes them consistently.
- **Affected files:** post/comment/message/notification/friend repositories and services/controllers; corresponding frontend components; `docs/API.md`.
- **Dependencies:** P1-01, P1-02.
- **Acceptance criteria:** Each list endpoint has a documented limit/max; no unbounded list remains; stable ordering; frontend infinite scroll works; tests cover boundaries.
- **Testing:** Integration tests for first/last page, empty page, invalid limit; manual UI scroll.

## P1-04 — Complete the friend lifecycle

- **Priority:** P1
- **Complexity:** M
- **Description:** Add decline, remove, and block/unblock endpoints, policies, UI wiring, and notifications; return relationship state with user lists/profiles.
- **Reason:** README claims remove friends; Decline is a dead button; block is schema-only.
- **Expected outcome:** Users can decline, remove, and block/unblock; lists and counts update; blocked users cannot interact.
- **Affected files:** `friends/*`, `users/profile.service.ts`, `frontend/src/features/friend/*`, notification subscribers.
- **Dependencies:** P1-01.
- **Acceptance criteria:** All transitions enforce valid state; two-user tests; blocked users cannot message/request; UI updates without refresh; notifications emitted.
- **Testing:** State-machine tests for every transition and invalid transition.

## P1-05 — Implement post privacy end-to-end

- **Priority:** P1
- **Complexity:** L
- **Status:** Done (basic). `Post.visibility`, create/edit selectors, badge, feed/profile/search/single-post filtering, comment/like guards, highlights filtering, backfill, and unit tests are implemented.
- **Description:** Add `visibility` (`public`/`friends`/`onlyMe`), a create/edit selector, and enforce it in feed, profile, single-post, comments, search, and highlights.
- **Reason:** README claims privacy; all posts were previously global.
- **Expected outcome:** Users choose visibility; unauthorized users cannot see or interact with restricted posts anywhere.
- **Affected files:** `post.model.ts`, `post.policy.ts`, post/comment/search/profiles services and repositories, feed/profile frontend, `docs/DATABASE.md`, `docs/API.md`.
- **Dependencies:** P1-01, P1-04 (friendship lookup).
- **Acceptance criteria:** Visibility persisted; feed filtered; single-post/comments/search enforce it; friends-only uses accepted friendship; only-me visible only to owner; tests for each. Complete for the API and core UI.
- **Testing:** Unit tests cover the policy matrix, feed filter, single-post visibility, edits, likes, and legacy backfill behavior. Remaining: HTTP multi-user integration and browser E2E.

## P1-06 — Add post detail page and fix sharing

- **Priority:** P1
- **Complexity:** M
- **Status:** Done
- **Description:** Added `/post/:postId`, authenticated single-post fetch, inline comments, loading/error states, and working share links. Profile media grids and post timestamps link to the detail page.
- **Reason:** Share links previously pointed to a nonexistent route; the single-post API was unused and public.
- **Expected outcome:** Share links open a working post page with comments and likes.
- **Affected files:** `frontend/src/routes/AppRoutes.jsx`, `features/post/PostDetailPage.jsx`, `Post.jsx`, comment components, `postService.js`, backend `post.routes.ts`.
- **Dependencies:** P0-01.
- **Acceptance criteria:** Route renders post/comments; error state works; share URL works; page is responsive. Complete.
- **Testing:** Component/e2e happy path still required; backend typecheck passes.
- **Remaining:** Comment pagination and privacy enforcement (privacy is a separate task).

## P1-07 — Complete the notification center

- **Priority:** P1
- **Complexity:** M
- **Status:** Partial — shared provider, live badge, filters, date groups, mark-read, mark-all-read, delete, clear-all, and post links are implemented. Pagination and additional event types remain.
- **Description:** Wire mark-read/delete/clear-all, add unread counts, pagination, filters, and missing event types (friend request, message if in scope), plus realtime badge updates.
- **Reason:** Backend endpoints existed but were unused; notifications were incomplete.
- **Expected outcome:** Users can manage notifications and see accurate unread state.
- **Affected files:** `notifications/*`, `frontend/src/features/notification/*`, `NavNotification.jsx`, friend/message services if adding events.
- **Dependencies:** P0-05, P0-02, P1-03.
- **Acceptance criteria:** Read/delete/clear work and persist; badge equals unread count; no crashes; ownership enforced. Pagination and new event types remain.
- **Testing:** API integration + component tests; manual two-user flow.

## P1-08 — Harden search and add post-search UI

- **Priority:** P1
- **Complexity:** M
- **Description:** Escape regex input, add limits/pagination, debounce user search, add a post-search results page, and consolidate the duplicate search endpoints.
- **Reason:** Regex injection/ReDoS risk; no post search UI; duplicate APIs.
- **Expected outcome:** Safe, paginated user and post search with a usable UI.
- **Affected files:** `user.repository.ts`, `search/*`, `post.repository.ts`, `NavSearch.jsx`, new search page, `docs/API.md`.
- **Dependencies:** P1-01, P1-03.
- **Acceptance criteria:** Special characters handled; no 500 on malformed input; limits enforced; post results paginated; one canonical endpoint per capability.
- **Testing:** Unit tests for escaping; integration tests for special chars/empty; UI manual.

## P1-09 — Fix profile correctness and comment counts

- **Priority:** P1
- **Complexity:** S
- **Description:** Return the friend count in the current-user payload (or fetch it), return `[]` for empty highlights, allow clearing bio, delete old avatars (covered by P0-03), and make comment counts use one canonical source.
- **Reason:** Own profile always shows 0 friends; empty highlights produce an error; comment count updates are invisible.
- **Expected outcome:** Accurate profile stats and comment counts; no error toast for an empty highlight list.
- **Affected files:** `users/user.service.ts` / `auth` mapping, `highlight.service.ts`, `PostLikeCommentCount.jsx`, `PostContainer.jsx`, `comment.service.ts`.
- **Dependencies:** P0-03.
- **Acceptance criteria:** Friend count correct; highlights 200 `[]`; bio can be cleared if product allows; comment count updates and survives refresh.
- **Testing:** Profile API tests; component test for count update.

## P1-10 — Implement settings persistence or hide the pages

- **Priority:** P1
- **Complexity:** M
- **Status:** Partial - Account, Privacy, Security, and Notification settings are functional and persisted; backend tests cover the settings service. Session revocation after a password change, email change, account deletion, and frontend component tests remain.
- **Description:** Implement account update and change-password flows; persist notification/privacy preferences or remove those pages until defined. Add a save/cancel UX and validation.
- **Reason:** Settings pages are placeholders with inert fields.
- **Expected outcome:** Settings are either functional and tested or not presented as functional.
- **Affected files:** `frontend/src/features/settings/**`, auth/profile services, backend profile/password endpoints, User preferences.
- **Dependencies:** P1-01.
- **Acceptance criteria:** Account name/bio update works; password change verifies current password and invalidates sessions; preferences persist or are removed; tests.
- **Testing:** API + component tests; manual reload persistence.

## P1-11 — Consolidate the frontend API/state layer

- **Priority:** P1
- **Complexity:** M
- **Description:** Remove dead services, add a 401 interceptor, standardize error handling, and adopt one server-state strategy (React Query or documented local patterns). Remove unused dependencies.
- **Reason:** Fragmented fetching causes stale data and duplicated logic; React Query is installed but unused.
- **Expected outcome:** One predictable data layer; auth expiry handled centrally; dead code/deps removed.
- **Affected files:** `frontend/src/api/*`, feature services, components, `package.json`.
- **Dependencies:** P1-01.
- **Acceptance criteria:** All requests go through the shared client; 401 redirects/handles consistently; one query strategy documented; unused deps removed; lint/build pass.
- **Testing:** Unit tests for the client/interceptor; manual smoke of main flows.

## P1-12 — Audio/video calling (core repair) — mostly complete

- **Priority:** P1
- **Complexity:** L
- **Status:** Core done; TURN and automated tests remain.
- **Description:** Authenticated signaling, server-side call registry, call state machine, timeouts/busy/missed, media/peer lifecycle, single call UI, mute/camera controls, cleanup, and persistence are implemented. See `docs/calling/`.
- **Reason:** The previous implementation was nonfunctional and unsafe.
- **Expected outcome:** Working one-to-one audio/video calls with an explicit lifecycle and safe signaling.
- **Affected files:** `Backend/socketIo.ts`, `Backend/src/modules/calls/*`, `frontend/src/features/call/*`, `ChatBox.jsx`, `AppRoutes.jsx`, `App.jsx`, docs/calling.
- **Dependencies:** P0-02.
- **Acceptance criteria:** Core flow works; TURN is configured and verified; real-device/browser matrix passes; automated signaling/lifecycle tests run in CI; a dedicated history page is optional.
- **Testing:** `docs/calling/TESTING_STRATEGY.md`; two-browser manual matrix; TURN relay test; socket integration tests.
- **Remaining:** TURN deployment, automated socket/E2E tests, dedicated call-history page, microphone device selection, real-device output-routing verification, multi-instance registry.

## P1-13 — Reliability, accessibility, and observability pass

- **Priority:** P1
- **Complexity:** M
- **Description:** Add an error boundary, standardized loading/empty/error states, accessible controls, a dark-mode decision, and a basic `/health` endpoint + structured request logging.
- **Reason:** White-screen risk, inaccessible controls, no diagnostics.
- **Expected outcome:** Failures degrade gracefully; core flows are keyboard/screen-reader usable; health/uptime and logs exist.
- **Affected files:** `frontend/src/main.jsx`, `App.jsx`, components, `Backend/index.ts`, new middleware.
- **Dependencies:** P1-11.
- **Acceptance criteria:** Boundary catches render errors; lint a11y checks pass for touched components; `/health` returns status; request logs include method/path/status/duration; no secrets logged.
- **Testing:** Error-boundary test; manual keyboard/a11y audit; health check test.

## P1-14 — Migrate the `meidaIndex` field safely

- **Priority:** P1
- **Complexity:** S
- **Description:** Introduce `mediaIndex`, dual-read old `meidaIndex`, backfill existing documents, switch writes, then remove the old field in a later release.
- **Reason:** The typo is persisted in the data and API, causing long-term confusion.
- **Expected outcome:** New data/API uses `mediaIndex`; old highlights still render during migration.
- **Affected files:** `user.model.ts`, `user.repository.ts`, `user.mapper.ts`, `highlight.service.ts`, migration script, `docs/DATABASE.md`.
- **Dependencies:** P1-01; migration tooling.
- **Acceptance criteria:** Reads support both fields; backfill verified; writes use the new field; tests for old/new data; documented rollback.
- **Testing:** Migration on a seeded database; API tests for both shapes.

## P1-15 — Add a test foundation

- **Priority:** P1
- **Complexity:** L
- **Description:** Install and configure backend (Vitest/Supertest) and frontend (Vitest/RTL) test runners, add fixtures/factories, a test database strategy, and CI test jobs. Start with auth, posts, friends, notifications, and socket auth.
- **Status:** Partial - 79 backend unit tests (auth email, calls, messaging, notifications, post privacy/likes, profiles, highlights, settings, uploads) and 21 frontend helper tests exist; backend HTTP/socket integration and frontend component/E2E coverage remain.
- **Reason:** Coverage is partial; most changes are still unverified.
- **Expected outcome:** A repeatable test suite runs locally and in CI.
- **Affected files:** `Backend/package.json`, `frontend/package.json`, test config, `Backend/tests`, `frontend/tests`, `.github/workflows/ci.yml`.
- **Dependencies:** P0-01.
- **Acceptance criteria:** At least the critical flows above covered; tests isolated from production services; CI runs them; documented commands.
- **Testing:** The suite itself plus a deliberately failing test to prove CI catches it.

---

# P2 — Important UX and Product Enhancements

## P2-01 — Bookmarks/saved posts

- **Priority:** P2 · **Complexity:** M
- **Description:** Add save/unsave endpoints, a saved-posts collection or user field, a profile tab, and optimistic UI.
- **Reason:** Advertised but absent; the profile tab icon already exists.
- **Expected outcome:** Users save posts and view them later.
- **Affected files:** new `saved` module or User field, `profile` tabs, post actions, API docs.
- **Dependencies:** P1-03, P1-09.
- **Acceptance criteria:** Toggle persists; saved tab lists saved posts with pagination; ownership enforced; tests.
- **Testing:** API + component tests; manual.

## P2-02 — Hashtags, mentions, and real trending

- **Priority:** P2 · **Complexity:** L
- **Description:** Parse hashtags/mentions on write, store normalized tags, add hashtag pages/search, and compute trending topics from recent engagement.
- **Reason:** Advertised; currently a static sidebar and a text index.
- **Expected outcome:** Searchable hashtags and data-driven trends.
- **Affected files:** post model/service, search, new trending endpoint/cache, frontend renderer/sidebar.
- **Dependencies:** P1-08.
- **Acceptance criteria:** Tags extracted safely; search works; trends reflect real data and are cached; tests.
- **Testing:** Parser unit tests; aggregation tests; UI manual.

## P2-03 — Typing indicators, read receipts, and presence

- **Priority:** P2 · **Complexity:** M
- **Description:** Add authenticated socket events for typing and presence, persist read state, and render indicators.
- **Reason:** Advertised; currently absent; requires socket auth.
- **Expected outcome:** Real-time typing/presence and per-message read state.
- **Affected files:** `socketIo.ts`, message model/service, `ChatBox`, `ChatInputs`, conversation list.
- **Dependencies:** P0-02, P1-03.
- **Acceptance criteria:** Events are scoped to the conversation; read state persists; no leaks; tests/manual.
- **Testing:** Socket integration tests; two-browser manual.

## P2-04 — Conversation list with unread counts

- **Priority:** P2 · **Complexity:** M
- **Description:** Add a conversations endpoint (last message, timestamp, unread count), sort by activity, and render a real inbox.
- **Reason:** Messenger lists all friends with no preview or unread state.
- **Expected outcome:** A usable inbox.
- **Affected files:** messages module, `Messanger.jsx`, `MessangerBox.jsx`.
- **Dependencies:** P1-03, P2-03 (read state).
- **Acceptance criteria:** Inbox shows last message/time/unread; pagination; updates in realtime; tests.
- **Testing:** API tests with seeded conversations; UI manual.

## P2-05 — Nested comment replies

- **Priority:** P2 · **Complexity:** M
- **Description:** Implement reply create/list/delete using the existing `replies[]` schema or migrate to a parent-reference model, plus notifications.
- **Reason:** Schema exists but no behavior; README claims nested comments.
- **Expected outcome:** Threaded replies with proper authorization.
- **Affected files:** comment model/service/repository/controller/routes, comment UI, notifications.
- **Dependencies:** P1-07.
- **Acceptance criteria:** One-level (or defined-depth) replies; delete/edit rules; reply notifications; tests.
- **Testing:** API state tests; UI manual.

## P2-06 — Navigation, dead links, and branding cleanup

- **Priority:** P2 · **Complexity:** S
- **Description:** Remove or implement `/timeline`, `/account`, `/search`; centralize route config; fix mobile active state; choose one brand and fix favicon/OG assets.
- **Reason:** Dead links and inconsistent branding.
- **Expected outcome:** Coherent navigation and branding.
- **Affected files:** `AppRoutes.jsx`, Navbar/MenuBar/MobileNav, `index.html`, public assets.
- **Dependencies:** None.
- **Acceptance criteria:** No dead links; active states correct; one brand; assets exist; lint/build pass.
- **Testing:** Route smoke tests; manual responsive check.

## P2-07 — Media performance and code splitting

- **Priority:** P2 · **Complexity:** M
- **Description:** Optimize Cloudinary URLs (transforms/srcset), lazy-load images/routes, and measure bundle size.
- **Reason:** Full-size media and eager pages hurt mobile performance.
- **Expected outcome:** Faster first load and scrolling.
- **Affected files:** media components, `AppRoutes.jsx`, `vite.config.js`.
- **Dependencies:** P1-11.
- **Acceptance criteria:** Route-level chunks; responsive images; improved Lighthouse metrics; no visual regressions.
- **Testing:** Lighthouse before/after; manual.

## P2-08 — Reporting and moderation

- **Priority:** P2 · **Complexity:** L
- **Description:** Add report endpoints/models, an admin/moderation queue, and actions (remove content, suspend user).
- **Reason:** Consumer social requires abuse handling; nothing exists.
- **Expected outcome:** Users can report; moderators can act; audit trail.
- **Affected files:** new moderation module, roles, frontend dialogs/admin UI.
- **Dependencies:** P0-08, P1-01.
- **Acceptance criteria:** Report flow works; role-gated queue; actions logged; tests.
- **Testing:** Permission matrix + integration tests.

## P2-09 — Feed ranking/recommendations

- **Priority:** P2 · **Complexity:** L
- **Description:** Replace pure reverse-chronological feed with a ranked score (recency, engagement, relationship) and cache it.
- **Reason:** Advertised; improves retention.
- **Expected outcome:** Ranked feed with explainable signals and fallback.
- **Affected files:** post service/repository, cache layer, API.
- **Dependencies:** P1-02, P1-03, P2-02.
- **Acceptance criteria:** Deterministic ranking; fallback for new users; pagination stable; metrics.
- **Testing:** Scoring unit tests; load test.

## P2-10 — PWA and push notifications

- **Priority:** P2 · **Complexity:** M
- **Description:** Add manifest/service worker, installability, and web push for notifications.
- **Reason:** Mobile engagement; metadata already alludes to PWA.
- **Expected outcome:** Installable app with push opt-in.
- **Affected files:** `frontend/index.html`, new manifest/sw, notification backend (subscriptions).
- **Dependencies:** P1-07.
- **Acceptance criteria:** Lighthouse PWA installable; push permission flow; unsubscribe; tests/manual.
- **Testing:** Manual install/push on supported browsers.

---

# P3 — Advanced and Future Opportunities

## P3-01 — Stories

- **Priority:** P3 · **Complexity:** L
- **Description:** 24-hour media stories with viewers, privacy, and expiry.
- **Reason:** README future list; differentiator.
- **Expected outcome:** Create/view/expire stories.
- **Affected files:** new stories module, frontend stories UI, media pipeline.
- **Dependencies:** P0-03, P1-05.
- **Acceptance criteria:** TTL expiry; viewer list; privacy; tests.
- **Testing:** Time-travel/TTL tests; UI manual.

## P3-02 — Groups and communities

- **Priority:** P3 · **Complexity:** L
- **Description:** Group model, membership/roles, group posts/chat.
- **Reason:** The messenger UI already hints at groups/communities.
- **Expected outcome:** Users create/join groups and interact within them.
- **Affected files:** new groups module, posts/messages scoping, UI.
- **Dependencies:** P1-04, P2-03.
- **Acceptance criteria:** Roles and membership enforced; group feed/chat; tests.
- **Testing:** Permission and pagination tests.

## P3-03 — AI caption suggestions

- **Priority:** P3 · **Complexity:** M
- **Description:** Suggest captions from media/text via a provider, with explicit consent and cost controls.
- **Reason:** README future list; differentiator.
- **Expected outcome:** Optional caption suggestions in the composer.
- **Affected files:** new AI service endpoint, create-post UI, env config.
- **Dependencies:** P0-09 (rate limits), P1-01.
- **Acceptance criteria:** Suggestions are optional; failures degrade gracefully; no media retention without consent; tests with mocks.
- **Testing:** Mocked provider tests; manual.

## P3-04 — Admin analytics dashboard

- **Priority:** P3 · **Complexity:** L
- **Description:** Aggregate users/posts/engagement and expose a role-gated dashboard.
- **Reason:** README future list.
- **Expected outcome:** Operational visibility.
- **Affected files:** new analytics module, roles, frontend admin UI.
- **Dependencies:** P2-08.
- **Acceptance criteria:** Role-gated; cached aggregates; no PII leakage; tests.
- **Testing:** Aggregation tests; permission tests.

## P3-05 — Scale-out infrastructure

- **Priority:** P3 · **Complexity:** L
- **Description:** Add a Socket.IO Redis adapter, durable job queue, TURN server, CDN/image pipeline, and multi-instance deployment.
- **Reason:** Current realtime/eventing is single-process and calls lack TURN.
- **Expected outcome:** Horizontally scalable realtime and reliable async work.
- **Affected files:** socketIo, events, media/email jobs, deployment config.
- **Dependencies:** P1-12, P2-10.
- **Acceptance criteria:** Two instances share rooms; jobs retry; calls work behind NAT; load test passes.
- **Testing:** Multi-instance integration/load tests.

## P3-06 — Optional end-to-end encrypted messaging

- **Priority:** P3 · **Complexity:** XL
- **Description:** Evaluate and implement E2EE (e.g., Signal protocol) for direct messages.
- **Reason:** Privacy differentiator; significant complexity.
- **Expected outcome:** Only participants can read message content.
- **Affected files:** messaging module, key management, clients.
- **Dependencies:** P3-05, security review.
- **Acceptance criteria:** Threat model documented; key rotation; no plaintext server storage; independent review.
- **Testing:** Cryptographic test vectors; security review.

---

# Sequencing Recommendation

| Milestone | Tasks | Goal |
|---|---|---|
| M0 — Trust | P0-01 → P0-02 → P0-03 → P0-04 → P0-09 | Make the system verifiable and not trivially exploitable |
| M1 — User-visible correctness | P0-05 → P0-06 → P0-07 → P0-08 | Fix crashes, broken controls, PII |
| M2 — Contracts and scale | P1-01 → P1-02 → P1-03 → P1-15 | Stable API, tests, performant lists |
| M3 — Complete the product loop | P1-04 → P1-05 → P1-06 → P1-07 → P1-08 → P1-09 → P1-10 | Friends, privacy, post detail, notifications, settings |
| M4 — Polish calling and reliability | P1-11 → P1-12 → P1-13 → P1-14 | Reliable UX; TURN/tests for calling |
| M5 — Growth | P2-* | Retention and differentiators |
| M6 — Advanced | P3-* | Scale and new product surfaces |

# Roadmap Validation Notes

- Every P0/P1 task maps to a confirmed defect or missing foundational capability.
- No task requires a full rewrite; all preserve the current module architecture.
- P1-12 was implemented as a repair; remaining calling work is tracked in `docs/calling/IMPLEMENTATION_PLAN.md` (TURN, tests, dedicated history page, device selectors).
- P3-05 is deferred until scale or calls require it; it is not a prerequisite for the MVP.
- Confirmed vs potential issues are separated in `docs/TECHNICAL_DEBT.md`; tasks depending on unverified environment facts are marked.
- No duplicate tasks: rate limiting is P0-09; validation is P1-01; pagination is P1-03; search safety is P1-08; privacy is P1-05.
- Each task is independently reviewable and has explicit acceptance/testing criteria.
- Unresolved product decisions (calls, messaging policy, privacy, SMTP, history rewrite) are called out as dependencies.
