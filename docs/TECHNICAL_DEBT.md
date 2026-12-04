# Technical Debt Register

> Evidence-based. "Confirmed" means the issue is visible in source. "Potential" means it depends on deployment/scale and was not verifiable from the repository.
> Severity: **Critical** (exploitable/data loss), **High** (major breakage/security), **Medium** (quality/scale), **Low** (cleanup).

## 1. Security Debt

| ID | Sev | Debt | Evidence | Impact | Resolution | Effort | Roadmap |
|---|---|---|---|---|---|---|---|
| TD-SEC-01 | Critical | **Resolved:** Socket.IO no longer trusts client-supplied `userId` | `Backend/socketIo.ts` now verifies the `accessToken` cookie/JWT and joins the verified room; call events are participant-scoped | Previously allowed impersonation, message/notification access, and call-signal injection | Keep cookie auth covered by socket tests; do not reintroduce client IDs | M | P0-02 (done) |
| TD-SEC-02 | High | **Resolved in code; deployment pending:** password reset/verification delivery | `auth.mailer.ts` uses `SMTP_*`/`MAIL_FROM`; `auth.service.ts` issues hashed single-use tokens and generic responses; auth routes are rate-limited | Real delivery still requires SMTP credentials/domain verification; without `SMTP_HOST` non-production logs links instead | Configure production SMTP, monitor deliverability, and run `npm run backfill:auth-email` | M | P0-04 (code done) |
| TD-SEC-03 | Critical | **Resolved:** Upload validation and cleanup | `middleware/multer.ts` enforces MIME/extension/size/file-count allowlists and removes temp files; `upload-policy.ts`, `cloudinary.ts`, and services normalize types and delete orphaned or replaced assets | Previously allowed arbitrary file upload/DoS, invalid media types reaching the Post enum, and orphaned Cloudinary assets | Keep limits configurable, add upload throttling in P0-09, and verify live Cloudinary cleanup | M | P0-03 (done) |
| TD-SEC-04 | High | Partial rate limiting; no security headers or CSRF strategy | `shared/http/rate-limit.ts` covers auth routes in-memory; `index.ts` has no helmet or CSRF; other routes are unthrottled | Auth brute force is limited per process, but uploads/messages/feed remain unthrottled and limits reset on restart or scale-out | Add a shared limiter, helmet, body limits, and a CSRF decision | S/M | P0-04, P0-09 |
| TD-SEC-05 | High | JWTs have no refresh flow; logout does not revoke | 1-day JWT includes `tokenVersion`; password reset/change and email change increment it; logout only clears the cookie | Password/email changes now revoke older sessions, but logout leaves a copied token valid until expiry and there is no refresh rotation | Add a session store/refresh tokens and revoke on logout | M | P0-04 |
| TD-SEC-06 | Medium | PII over-exposure | `friend.repository.ts` populates `name email imageUrl`; `getAllUsers` exposes email for every addable user; profile posts expose creator name/image only | Email harvesting and privacy violations | Return only fields the UI needs; add privacy policy; paginate/search users | M | P0-08 |
| TD-SEC-07 | Medium | Regex injection in user search | `user.repository.ts`: `name: { $regex: text, $options: "i" }` with raw input | Invalid patterns cause 500s; crafted patterns can cause CPU exhaustion | Escape regex or use text/Atlas search; add limits | S | P1-08 |
| TD-SEC-08 | Medium | **Partially resolved:** post read authorization; messaging remains open | Single posts require auth and enforce post visibility; messages still allow any authenticated sender/receiver pair unless `messagePrivacy` is friends-only | Private post exposure is addressed; message spam policy remains | Keep post policy tests current; define messaging policy | M | P0-08/P1-05 |
| TD-SEC-09 | Medium | User media committed to git | `git ls-files` includes files under `Backend/public/uploads/` | Privacy exposure, repo bloat, accidental redistribution | Remove from tracking (and history with approval); add to `.gitignore` | S/L | P0-07 |
| TD-SEC-10 | Medium | No request size limits beyond Express defaults; no content max length | `express.json` default 100kb; post/comment/message text unbounded | Storage abuse and oversized payloads | Add schema-level max lengths and explicit body limits | S | P0-04, P1-01 |
| TD-SEC-11 | Medium | **Resolved:** email/account enumeration on register, login, and email sends | Register, reset request, resend verification, and email-change request return generic messages; login returns one 401 message | Account discovery via those flows is mitigated | Keep generic responses in tests | S | P0-04 (done) |
| TD-SEC-12 | Low | CORS allowlist contains an origin without a scheme | `constant.ts` includes `"192.168.254.3:5173"` | Confusing config; may silently fail or be unnecessary | Remove or add a scheme; document LAN usage | S | P0-01 |

## 2. Data and Database Debt

| ID | Sev | Debt | Evidence | Impact | Resolution | Effort | Roadmap |
|---|---|---|---|---|---|---|---|
| TD-DB-01 | High | Hot-path indexes missing | Only `User.email`, `Friend.userId`, `Post.content` text | Slow feed/profile/comments/notifications/messages as data grows | Add documented compound indexes | S/M | P1-02 |
| TD-DB-02 | High | Unbounded embedded arrays | `Post.likes`, `Post.comments`, `Comment.likes`, all `Friend` arrays | 16 MB document limit, write amplification, expensive reads | Move relationships to separate collections or cap/paginate | L | P1-02/P2 |
| TD-DB-03 | High | Skip pagination + `countDocuments` per feed page | `post.service.ts` `getFeed` | Degrades linearly; inconsistent pages under writes | Cursor pagination, denormalized counters | M | P1-03 |
| TD-DB-04 | Medium | Duplicate comment source of truth | `Comment.postId` and `Post.comments[]` | Inconsistency on partial failure; extra writes | Choose one source; migrate the other | M | P1-01/P1-03 |
| TD-DB-05 | Medium | No migrations or seed scripts | No `migrations/`, no test fixtures | Risky schema changes; non-reproducible environments | Adopt forward-only migrations + seed script | M | P1-02 |
| TD-DB-06 | Medium | Persisted typo `meidaIndex` | `user.model.ts`, `user.repository.ts`, `user.mapper.ts`, `highlight.service.ts` | Confusing API/data; risky rename later | Dual-read/write migration, then rename | S | P1-14 |
| TD-DB-07 | Medium | Partially resolved: weak referential integrity/cascades | No user deletion; highlights dangle after post delete; new comment/message media stores publicIds and is deleted, but legacy assets remain | Orphaned refs/assets and privacy leaks | Define lifecycle rules and implement cascades/queues | M | P1-06, P2 |
| TD-DB-08 | Low | `Friend` has no timestamps | `friend.model.ts` | Cannot show friendship age or audit changes | Add timestamps (with migration consideration) | S | P1-04 |
| TD-DB-09 | Low | **Resolved for new uploads:** Media metadata | `message.model.ts` stores `mediaPublicId`/`mediaType`; `comment.model.ts` stores `imagePublicId`/`imageType`; delete flows remove the Cloudinary asset | Legacy media without publicIds still cannot be cleaned up | Backfill publicIds where recoverable or accept legacy orphans | S | P0-03 (done) |
| TD-DB-10 | Low | No TTL/retention policy | Notifications/messages live forever | Storage growth; privacy retention | Add TTL for transient data per product policy | S | P2 |

## 3. Backend Architecture and Code Quality

| ID | Sev | Debt | Evidence | Impact | Resolution | Effort | Roadmap |
|---|---|---|---|---|---|---|---|
| TD-BE-01 | High | Inconsistent API envelopes/status codes | Controllers return varied shapes; create returns 200; middleware errors differ | Frontend branching, fragile consumers | Define one contract; migrate incrementally | M | P1-01 |
| TD-BE-02 | Medium | Duplicate routes and search logic | Profile/highlight mounted twice; `/auth/search` vs `/search/users`; two post-search endpoints | Ambiguous API surface, duplicated maintenance | Choose canonical routes; alias deprecated ones | S | P1-01 |
| TD-BE-03 | Medium | No schema validation layer | Manual checks scattered in services; `express.json({strict:false})` | Missing/edge-case input reaches DB; inconsistent 400s | Add Zod/Valibot schemas per endpoint | L | P1-01 |
| TD-BE-04 | Medium | Services return raw Mongoose documents | e.g. `getFeed`, `findById` results returned directly | Accidental field leakage; unstable contracts | Explicit DTO mappers for every response | M | P1-01 |
| TD-BE-05 | Medium | Duplicate `assertObjectId` | `shared/validation/object-id.ts` and `friend.validation.ts` | Divergent behavior | Delete the duplicate; import shared | S | P1-01 |
| TD-BE-06 | Medium | Auth repository duplicates user queries | `auth.repository.ts` reimplements findByEmail/findById/updatePassword already in `user.repository.ts` | Two sources of truth | Consolidate on one user repository | S | P1-11 |
| TD-BE-07 | Medium | In-process event bus is not durable/multi-instance | `shared/events/event-bus.ts` | Lost notifications on crash; split behavior on scale-out | Add a queue or Redis pub/sub when scaling | L | P3-05 |
| TD-BE-08 | Medium | No structured logging/observability | `console.log`/`console.error` only | Slow diagnosis; no correlation | Request IDs, structured logs, health endpoint | M | P1-13 |
| TD-BE-09 | Low | Comment create/delete are not transactional | Separate comment insert/push and delete/pull | Inconsistent references on failure | Use transactions or derive counts | S | P1-01 |
| TD-BE-10 | Low | Cloudinary delete errors are swallowed | `util/cloudinary.ts` catches and logs | Silent orphaned assets | Return/report failures; retry queue | S | P0-03 |
| TD-BE-11 | Low | Unused/duplicate modules and types | `friend.validation.ts`, unused JWT/media types, `blockedFriend`, `replies` | Noise and false expectations | Remove or implement | S | P1-01 |
| TD-BE-12 | Medium | TypeScript `noImplicitAny` is disabled | `Backend/tsconfig.json` sets `noImplicitAny: false`; enabling it reports 535 errors | Implicit `any` hides type errors while `strict` is nominally on | Type the 535 sites incrementally, then remove the override; do not weaken other strict options | L | P1-15 |

## 4. Frontend Debt

| ID | Sev | Debt | Evidence | Impact | Resolution | Effort | Roadmap |
|---|---|---|---|---|---|---|---|
| TD-FE-01 | Low | **Resolved:** Notification popup crash | Shared `NotificationsProvider` owns array state/socket subscription; popup no longer spreads booleans | Live notifications and badge updates work | Add pagination later | S | P0-05 (done) |
| TD-FE-02 | Medium | Post editing has no UI | Backend endpoints exist; the edit menu is hidden | Owners cannot edit posts in-app | Add owner-only edit modal/service and update the feed | S | P0-06 |
| TD-FE-03 | High | Audio/video calling was nonfunctional | Event mismatch, no call identity/state, peer lifecycle broken, no TURN | Broken advertised feature | Core replaced with CallProvider + backend call module; TURN deployment and automated tests remain | L | P1-12 (core done) |
| TD-CALL-01 | High | No TURN deployment/validation | Only configurable STUN/TURN env exists; no TURN server is provisioned | Calls fail on restrictive NAT/firewalls | Provision TURN, test relay-only, use short-lived credentials | M | C-05 |
| TD-CALL-02 | High | No automated calling tests | No unit/socket/E2E coverage for calls | Signaling/media regressions unverified | Add Vitest/socket tests + Playwright fake-media E2E | L | C-13 |
| TD-CALL-03 | Medium | In-memory call registry | `call.registry.ts` is process-local | Multi-instance backend splits active calls | Redis/shared registry + Socket.IO Redis adapter | L | C-15 |
| TD-FE-04 | Low | **Resolved:** Comment counts use a local canonical count | `Post.jsx` owns `commentCount`; create/delete update it | Counts now update immediately in the mounted post | Sync across views/realtime later | S | P1-09 (done) |
| TD-FE-05 | Low | **Resolved:** Comment input loading state | `CommentInput.jsx` now resets loading in `finally` and validates before sending | No stuck spinner | Keep the pattern for new async actions | S | P0-06 (done) |
| TD-FE-06 | Medium | **Resolved:** Settings UI is functional | Account, privacy, security, and notification pages now save through backend endpoints | Misleading product surface | Keep tests current when settings change | M | P1-10 (done) |
| TD-FE-07 | Medium | Dead links/routes | `/timeline`, `/account`, `/search` | 404/redirect confusion | Centralize route config; add or remove routes | S | P2-06 |
| TD-FE-08 | Medium | No error boundary; weak loading/error states | App shell renders directly | White-screen crashes; silent failures | Add boundary + consistent states | M | P1-13 |
| TD-FE-09 | Medium | Accessibility gaps | Icon-only buttons, clickable divs, missing labels/alt | Not usable with keyboard/screen readers | Semantic controls, labels, focus states | M | P1-13 |
| TD-FE-10 | Medium | Server state duplicated across local hooks | Feed/post/chat/friend state split across components | Stale data, inconsistent counts, race conditions | Adopt a single query/cache strategy | M | P1-11 |
| TD-FE-11 | Low | Dead/duplicate code | `socket.jsx`, two skeletons, `getAllFriend`, unused tab icons | Confusion and bundle noise | Remove after confirming no consumers | S | P1-11 |
| TD-FE-12 | Low | Hard-coded production URL | `utils/constants.js` | Environment coupling; cannot stage | Use Vite env vars with documented defaults | S | P0-01 |
| TD-FE-13 | Low | UI exposes unauthorized actions | Edit/delete menus shown to non-owners | Failed requests and confusing UX | Pass ownership flags or hide actions | S | P1-09 |
| TD-FE-14 | Low | Branding inconsistency | Gen-Z / Hell'O / Smart Learn; missing favicon/preview assets | Unprofessional presentation | Choose brand, fix metadata/assets | S | P2-06 |

## 5. Testing, CI, and Operations Debt

| ID | Sev | Debt | Evidence | Impact | Resolution | Effort | Roadmap |
|---|---|---|---|---|---|---|---|
| TD-OPS-01 | High | Automated test coverage is partial | 79 backend unit tests (auth email, calls, messaging, notifications, post privacy/likes, profiles, highlights, settings, uploads) and 21 frontend helper tests exist; no HTTP/socket integration, component, browser, or WebRTC tests | Signaling/media and API regressions remain unverified | Add socket/API integration + Playwright fake-media suites | L | P1-15 |
| TD-OPS-02 | High | **Resolved:** CI and security baseline | `.github/workflows/ci.yml` runs both apps plus actionlint; `.github/workflows/security.yml` runs CodeQL, Gitleaks, dependency review, and high-severity audits; Dependabot is configured | Consistent checks and security scanning are available | Keep CI green; enable manual branch protection and Dependabot security updates | S | P0-01 (done) |
| TD-OPS-03 | High | README materially inaccurate | README features vs `docs/FEATURES.md` | Misleads users/contributors/AI agents | Rewrite README to as-built + link docs | S | P0-01 |
| TD-OPS-04 | Medium | **Resolved:** TypeScript migration | Old JS files removed; TS sources committed; typecheck/build pass | Risk of accidental revert eliminated | Keep CI typechecking on every PR | S | P0-01 (done) |
| TD-OPS-05 | Medium | No deployment config in repo | No Docker/Render/Vercel backend config; deployment uses host-side Git integrations | Deploys are not reproducible from the repository | Deployment steps and required secrets are documented in `docs/CI-CD.md` and the README; add IaC only if the deployment grows | S | P0-01 |
| TD-OPS-06 | Medium | No health endpoint/metrics | `index.ts` only listens | No uptime checks or diagnostics | Add `/health` + structured logs | S | P1-13 |
| TD-OPS-07 | Medium | No background job processing | Email/media/notifications inline | Latency and lost work on failure | Add queue when volume requires | L | P3-05 |
| TD-OPS-08 | Low | Incomplete env example | `.env.example` now includes SMTP settings but still omits `PORT`, `NODE_ENV`, `CLIENT_URL_2..9` | Setup friction | Complete and document | S | P0-01 |
| TD-OPS-09 | Low | Unused dependencies | frontend `@tanstack/react-query`, `next-themes` (partial); backend `http`, `path`, `nodemon` | Install size/attack surface | Remove after confirming | S | P1-11 |

## 6. Confirmed vs Potential

### Confirmed from source

- All Critical/High items above, except where explicitly marked potential.
- Partial test coverage (backend auth/call/settings tests only) and remaining README/doc drift.
- Notification crash, post edit break, video-call mismatch, comment count bug.
- SMTP-based auth email (production credentials pending), in-memory auth throttling, upload validation gaps.
- Missing indexes/pagination/unbounded arrays.
- Committed uploads and PII exposure via user lists.

### Potential / environment-dependent (verify before acting)

| Item | Why unverified |
|---|---|
| Transactions fail in some environments | Depends on replica-set topology; Atlas normally supports transactions |
| Cookie `SameSite=None` works correctly | Depends on actual frontend/backend domains and browser behavior |
| Production backend runs current TS build | Build/deploy configuration is not in the repo |
| Cloudinary audio/raw behavior | Depends on account settings and resource types |
| Committed uploads contain personal data | Files exist; ownership/consent cannot be determined from code |
| Multi-instance realtime is broken | Only relevant if more than one backend instance runs |
| Email deliverability | SMTP code exists, but no production credentials/domain verification are configured in the repo |

## 7. Highest-ROI Cleanup Order

1. Fix verification (CI, test baseline) — without it, everything else is risky.
2. Authenticate sockets.
3. Harden uploads and auth (reset, rate limits, headers).
4. Fix user-visible broken flows (notification, post edit).
5. Establish validation + response contract.
6. Add indexes/pagination and resolve the comment source of truth.
7. Complete or remove half-built features (settings, friend lifecycle).
8. Remove dead code/dependencies and correct documentation.

## 8. Debt Policy

- New code must not add a new item to this register without a roadmap task or an explicit note in the PR.
- When a debt item is fixed, update its row (mark resolved, date, PR) rather than deleting history.
- Do not use this register as permission to perform unrelated rewrites.
