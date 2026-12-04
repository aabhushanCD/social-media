# AGENTS.md

Operational contract for AI agents working in this repository. Read this first, then the linked docs. Keep changes small, verified, and consistent with the existing architecture.

## 1. Project Context

A MERN-style social network: React 19 + Vite SPA, Express 5 + TypeScript API, MongoDB/Mongoose, Socket.IO, Cloudinary.

Core domains: auth/accounts, profiles/highlights, posts/feed/comments/likes, friends, 1:1 messaging, notifications, user search, settings, and one-to-one audio/video calling.

**Maturity:** prototype/MVP. It is feature-rich but not production-hardened. The README now reflects the as-built state.

## 2. Current Repository State (verify before assuming)

- The Backend TypeScript migration is committed. Keep the module architecture and `.js` import suffixes.
- `Backend/npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test` pass.
- `frontend/npm run format:check`, `npm run lint`, `npm run build`, and `npm test` pass; ESLint currently reports 0 errors and 8 warnings.
- Backend unit tests cover auth email, calls, messaging, notifications, post privacy, post likes, profiles, highlights, settings, uploads, and preference enforcement (`cd Backend && npm test`, 79 passing). Frontend unit tests cover call audio-output, message-timeline, and post-privacy helpers (`cd frontend && npm test`, 21 passing); there are no component or browser/WebRTC tests yet.
- CI (`.github/workflows/ci.yml`) runs format/lint/typecheck/test/build for both apps plus actionlint. Security (`.github/workflows/security.yml`) runs CodeQL, Gitleaks, dependency review on PRs, and `npm audit --audit-level=high`.
- `Backend/public/uploads/` contains committed user media. Do not add to it or commit uploads.
- The `docs/` knowledge base exists and is the source of truth for behavior. `docs/CI-CD.md` is the source of truth for the pipeline.

## 3. Read These First

| Need | Read |
|---|---|
| Big picture | `docs/PROJECT_OVERVIEW.md` |
| How it works | `docs/ARCHITECTURE.md` |
| Where code lives | `docs/CODEBASE_GUIDE.md` |
| What actually works | `docs/FEATURES.md` |
| Endpoints/events | `docs/API.md` |
| Schema/indexes | `docs/DATABASE.md` |
| Standards | `docs/DEVELOPMENT_GUIDELINES.md` |
| Known debt | `docs/TECHNICAL_DEBT.md` |
| Prioritized work | `docs/ROADMAP.md` |
| CI/CD and required checks | `docs/CI-CD.md` |
| Workflow/prompts | `docs/AI_DEVELOPMENT_WORKFLOW.md` |

Do not rely on `README.md` for feature truth.

## 4. Architecture at a Glance

```txt
frontend: component -> feature service (axios) -> /api
backend: router -> verifyToken/multer -> controller -> service/policy -> repository -> Mongoose
shared: AppError, asyncHandler, withTransaction, mediaService, realtimeService, eventBus
realtime: Socket.IO room per userId; notifications via in-process EventEmitter
media: multer temp file -> Cloudinary -> metadata in Mongo
```

Backend domains are factory-wired in `Backend/index.ts`:

```txt
src/modules/{auth,users,posts,friends,messages,notifications,search}/
  <domain>.{model,types,repository,service,policy,controller,routes,module}.ts
```

Frontend features:

```txt
src/features/{auth,profile,post,comment,friend,message,notification,search,settings}/
  <feature>.service.js + components/ + pages/
```

## 5. Commands

```bash
# Backend (from Backend/)
npm install
npm run dev
npm run format:check  # Prettier
npm run lint          # oxlint
npm run typecheck     # must pass
npm run build
npm test              # Node test runner, 79 tests
npm start

# Frontend (from frontend/)
npm install
npm run dev
npm run format:check  # Prettier
npm run lint          # ESLint
npm run build
npm test              # Node test runner, 21 tests
npm audit --audit-level=high
```

Backend `npm test` runs the unit suite (auth email, calls, messaging, notifications, posts, profiles, settings, uploads). Frontend `npm test` runs the helper tests. Keep the scripts and CI steps in sync when adding tests. Use `npm ci` for a clean install; Node 22+ is required.

## 6. Hard Rules

### Scope

- Implement only the approved task. No drive-by refactors or formatting churn.
- One logical change per commit/PR.
- If a task is larger than expected, stop and propose a split.
- Do not rewrite the app, swap frameworks/ORMs/state libraries, or reorganize folders without explicit approval.

### Backend

- Keep the module factory + repository/service/controller layering.
- Services must not touch `req`/`res`; controllers must not query Mongoose.
- Throw `AppError` subclasses (`ValidationError`, `NotFoundError`, `ForbiddenError`, `ConflictError`, `UnauthorizedError`).
- Wrap every async route handler with `asyncHandler`.
- Use `assertObjectId` for IDs; use `withTransaction` for multi-document invariants and pass `{ session }` to repositories.
- TypeScript relative imports must end in `.js` (NodeNext), e.g. `./post.service.js`.
- Do not add `any`; type the data.
- Do not import models directly in services/controllers.

### Frontend

- Use the shared `api` axios instance and `useAuth()`/`useNotify()`.
- Keep feature code in `src/features/<feature>/`; generic primitives in `components/ui`.
- Use `@/` imports, Tailwind, and existing UI primitives.
- Handle loading, empty, error, and success states.
- Clean up every socket listener and effect timer.
- Do not add a second styling or state system.

### Security

- Enforce authorization server-side; never rely on hidden UI.
- Treat all client IDs as untrusted.
- Do not reintroduce client-supplied socket identity. Socket.IO is authenticated from the `accessToken` cookie; call events are participant-scoped.
- Validate upload MIME/size for any new upload path.
- Never commit `.env`, tokens, cookies, passwords, or user media.
- Do not log secrets or PII.
- Do not add wildcard CORS with credentials.
- Escape user input used in regex/queries/HTML.
- Add rate limiting/headers only via the approved roadmap tasks, not ad hoc.
- Pin third-party GitHub Actions to full commit SHAs, keep workflow permissions least-privilege, and never use `pull_request_target` or expose secrets to fork PRs.
- Do not disable, skip, or `continue-on-error` a required CI/security check to make a PR pass.

### Database

- Add timestamps to new schemas.
- Add indexes only with a documented query pattern; update `docs/DATABASE.md`.
- Avoid new unbounded embedded arrays for high-volume data.
- Do not rename persisted fields in one step; use dual reads/writes + backfill.
- There is no migration framework yet. Document any schema change and keep it backward-compatible.
- Keep `Post.comments` and `Comment.postId` consistent until the model is consolidated.

### API and Docs

- Do not rename/remove endpoints or response fields without updating all consumers and `docs/API.md`.
- Preserve existing path spellings (`getPostPagenation`, `like_dislikePost`, `messanger`) unless the task is explicitly to migrate them.
- Update `docs/FEATURES.md` when a feature's status changes.
- Update the roadmap task status when completing work.
- If behavior and docs disagree, fix the docs or the code—do not leave both.

## 7. Files to Inspect by Task

| Task | Inspect |
|---|---|
| Auth/session/reset | `Backend/src/modules/auth/*`, `shared/auth/verify-token.ts`, `frontend/src/features/auth/*` |
| Posts/feed | `Backend/src/modules/posts/*`, `frontend/src/features/post/*`, `components/Home.jsx` |
| Comments | `Backend/src/modules/posts/comment.*`, `frontend/src/features/comment/*` |
| Notifications | `Backend/src/modules/notifications/*`, `shared/events/event-bus.ts`, `frontend/src/features/notification/*` |
| Friends | `Backend/src/modules/friends/*`, `frontend/src/features/friend/*` |
| Messaging | `Backend/src/modules/messages/*`, `Backend/socketIo.ts`, `frontend/src/features/message/*` |
| Profiles/highlights | `Backend/src/modules/users/*`, `frontend/src/features/profile/*` |
| Calls | `Backend/src/modules/calls/*`, `Backend/socketIo.ts`, `frontend/src/features/call/*`, `ChatBox.jsx`, `docs/calling/*` |
| Build/deploy | `Backend/package.json`, `Backend/tsconfig.json`, `frontend/package.json`, `frontend/vercel.json`, `.github/workflows/ci.yml`, `.github/workflows/security.yml`, `docs/CI-CD.md` |

## 8. Known Broken or Misleading Areas

Do not assume these work:

- **Auth email:** code uses configurable SMTP and hashed single-use tokens (verification/reset/email change), but production credentials/domain verification are not configured. Without `SMTP_HOST`, non-production logs links instead of sending. Existing users need `npm run backfill:auth-email` before any verified-only policy.
- **Uploads:** MIME/size validation and temp-file cleanup are implemented; legacy media/orphan cleanup and live Cloudinary verification remain.
- **Post edit UI:** Owner-only `EditPostDialog` updates text and visibility; clearing text on a media post is not supported.
- **Calling:** core one-to-one flow is implemented; inline call history is shown in chat, but a dedicated history page, TURN, real-device/browser tests, and multi-instance registry remain. See `docs/calling/`.
- **Messaging:** text/media plus call history and soft deletion work; no pagination, read receipts, unread counts, or media-asset deletion after delete-for-everyone.
- **Settings:** account/privacy/security/notification pages are implemented; password reset/change and email change revoke older sessions via `tokenVersion`; 2FA and account deletion are absent.
- **Friend lifecycle:** no remove/decline/block endpoints; Decline button is dead.
- **Dead links/routes:** `/timeline`, `/account`, `/search`.
- **README claims:** refresh tokens, hashtags, bookmarks, typing/read/online, grouped notifications, global rate limiting/sanitization/roles, admin/moderation — not implemented. Email verification, post privacy, and auth-only (in-memory) throttling are implemented.

## 9. Safe Feature Workflow

1. Read `AGENTS.md` + relevant docs + source.
2. Restate goal, scope, non-goals.
3. Trace the existing request path end-to-end.
4. List affected modules, API/data changes, edge cases, risks.
5. Write a short plan; get approval if ambiguous/security-critical/contract-changing.
6. Implement the smallest coherent change.
7. Add tests or explain why not.
8. Run typecheck/lint/build and relevant manual checks.
9. Review the diff for scope creep, security, and secrets.
10. Report changes, verification, risks, follow-ups.

## 10. Verification Checklist

Before declaring done:

- [ ] Only intended files changed.
- [ ] `cd Backend && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build` passes.
- [ ] `cd frontend && npm run format:check && npm run lint && npm test && npm run build` passes (or the pre-existing warnings are unchanged and noted).
- [ ] `npm audit --audit-level=high` passes in both apps when dependencies changed.
- [ ] Relevant tests added and run (or documented exception); run `cd Backend && npm test` when touching calls or backend logic.
- [ ] Authorization verified with a second user for access-controlled changes.
- [ ] Error/empty/loading paths checked.
- [ ] API/DB docs updated.
- [ ] Workflow changes validated with actionlint and documented in `docs/CI-CD.md`.
- [ ] No secrets, uploads, `dist`, or `node_modules` staged.
- [ ] No unrelated formatting/dead code.
- [ ] Rollback is possible.

## 11. What AI Agents Must Not Do

- Do not revert the TypeScript migration or delete untracked source files.
- Do not “fix” the README by implementing every claim at once.
- Do not install dependencies without approval.
- Do not change public endpoints/fields or persisted data shapes without a compatibility plan.
- Do not bypass the repository/service layer or introduce a second architecture.
- Do not use `alert`/`confirm` for new flows.
- Do not claim tests/builds passed unless you ran them.
- Do not expose or copy `.env` values, user uploads, or personal data.
- Do not add features that require undefined product policy (privacy, messaging restrictions, calls) without asking.

## 12. Report Format

```md
## Summary
## Files changed
## Verification (commands + results; manual checks)
## API/data changes
## Risks/limitations
## Follow-ups (roadmap IDs)
## Not done (out of scope)
```

If something is uncertain, say so and state what would resolve it. A truthful partial result is better than an unverified claim.
