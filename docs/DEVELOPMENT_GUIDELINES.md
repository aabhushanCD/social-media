# Development Guidelines

> These rules describe the conventions already present and the minimum bar for new work.
> When existing code conflicts with a rule, prefer the rule for new code and avoid drive-by rewrites.

## 1. Prerequisites and Commands

```bash
# Backend
cd Backend
npm install
npm run dev          # tsx watch index.ts
npm run format:check # Prettier
npm run lint         # oxlint
npm run typecheck    # must pass
npm run build        # tsc -p tsconfig.json
npm test             # 79 unit tests
npm audit --audit-level=high
npm start            # node dist/index.js

# Frontend
cd frontend
npm install
npm run dev          # vite --host
npm run format:check # Prettier
npm run lint         # ESLint
npm test             # 21 helper tests
npm run build        # vite build
npm run preview
npm audit --audit-level=high
```

Backend `npm test` runs the unit suite. The frontend uses Node's test runner for DOM-free helper tests; component tests are still absent. When adding tests, add the corresponding script and CI step. Prettier uses `endOfLine: "lf"` and `.gitattributes` enforces LF; on Windows, re-checkout CRLF files instead of reformatting unrelated code.

## 2. Language and Tooling Rules

### Backend

- TypeScript only for new backend files. Do not add new `.js` source files.
- NodeNext modules: **relative imports must end with `.js`**, e.g. `import { x } from "./x.service.js"`.
- Prefer explicit types on public function parameters and return values. Avoid adding `any`; if unavoidable, isolate it and explain why.
- Do not enable `noImplicitAny: false` patterns in new code; type the data.
- Use `dotenv` only at process entry (`index.ts`, `ConnectDb.ts`); read config through `src/config/env.ts` for required secrets.
- Do not import Mongoose models directly in services/controllers; go through repositories injected by the module factory.

### Frontend

- JavaScript/JSX is the current standard. `src/lib/utils.ts` is the only TypeScript file.
- Use function components and hooks. Do not add class components.
- Use the `@/` alias for cross-folder imports.
- Use the shared `api` axios instance; never create another axios client.
- Use `sonner`'s `toast` for user feedback.
- Use Tailwind utility classes and the existing `components/ui` primitives. Do not add a second CSS framework or component library.
- Do not hard-code API/socket URLs outside `src/utils/constants.js`.

## 3. Backend Conventions

### 3.1 Module Structure

New domain:

```txt
src/modules/<domain>/
  <domain>.model.ts
  <domain>.types.ts
  <domain>.repository.ts
  <domain>.service.ts
  <domain>.policy.ts        # optional, for authorization rules
  <domain>.controller.ts
  <domain>.routes.ts
  <domain>.module.ts
```

The module factory receives dependencies and returns `{ router, service, repository }`. Wire it in `Backend/index.ts`.

### 3.2 Layer Responsibilities

| Layer | Allowed | Forbidden |
|---|---|---|
| Router | path, middleware, `asyncHandler` | business logic |
| Controller | read `req`, call service, set status/JSON | Mongoose queries, business rules |
| Service | validation, authorization, orchestration, events | `req`/`res`, direct model access |
| Repository | Mongoose queries, sessions, `.lean()` | HTTP, notifications, business policy |
| Policy | pure assertions/predicates | DB access |
| Mapper | explicit DTO shaping | side effects |

### 3.3 Errors

- Throw `AppError` subclasses from `src/shared/errors/app-error.ts`.
- Use 400 for validation, 401 unauthenticated, 403 forbidden, 404 missing, 409 conflict.
- Do not return error JSON from services.
- Do not leak internals in 5xx messages; log the real error server-side.
- Do not use `console.log` for request handling. If logging is needed, add structured logging as part of an observability task.

### 3.4 Async and Transactions

- Every async route handler must be wrapped with `asyncHandler`.
- Use `withTransaction` for multi-document invariants. Pass `{ session }` into repository calls.
- Never start a transaction inside a repository.
- Remember transactions require a replica set.

### 3.5 Validation and Authorization

- Validate IDs with `assertObjectId` (use the shared helper, not the duplicate in `friend.validation.ts`).
- Check ownership/authorization in the service, never only in the UI.
- Treat all client-supplied IDs as untrusted.
- Socket.IO identity is derived from the verified `accessToken` cookie. Do not add client-supplied socket user IDs or bypass participant checks in call events.
- Do not add an endpoint that returns password hashes, reset tokens, or other users' emails without an explicit product/privacy decision.

### 3.6 Responses

- Prefer a single envelope going forward: `{ success, message?, data? }` or a documented domain key.
- Do not introduce new inconsistent shapes. If you must preserve an existing shape for compatibility, document it in `docs/API.md`.
- Use 201 for resource creation, 204 for empty deletes where practical.
- Return populated or explicitly shaped DTOs consistently; never rely on the frontend tolerating two shapes.

### 3.7 Media

- Use `mediaService`; do not call Cloudinary directly from feature services.
- Store `{ type, url, publicId, thumbnail? }` for post media and `{ publicId, type }` alongside message/comment media if deletion is needed.
- Validate MIME type and size at the multer layer for any new upload route.
- Delete replaced media (avatars) and failed-upload temp files.
- Never commit uploaded files.

### 3.8 Database

- Add an index only with a query pattern and a reason; document it in `docs/DATABASE.md`.
- Avoid unbounded embedded arrays for new high-volume data; prefer separate collections with pagination.
- Use `.lean()` for read-only queries that do not need document methods.
- Put timestamps on every new schema.
- Do not rename persisted fields without a backward-compatible migration.
- Keep `Post.comments` and `Comment.postId` consistent until the model is consolidated.

### 3.9 Events and Realtime

- Emit domain events (`post.liked`, `comment.created`, `post.deleted`) rather than calling notification services directly from post/comment services.
- Event subscribers must catch and log their own errors; do not crash the emitting request.
- Socket events must be authenticated and authorized before broadcast.
- Prefer payloads with stable IDs over populated documents.

## 4. Frontend Conventions

### 4.1 Feature Structure

```txt
src/features/<feature>/
  <feature>.service.js
  components/*.jsx
  pages/*.jsx        # only if routed
```

- Pages compose features; components stay presentational when possible.
- Put feature-specific UI in the feature; put generic primitives in `components/ui`.
- Add routes in `src/routes/AppRoutes.jsx` and guard them correctly.

### 4.2 Data Fetching and State

- Use the shared `api` instance.
- Keep service functions small and typed by usage (JS): one function per endpoint.
- Handle loading, empty, success, and error states explicitly.
- Do not fire requests during render or in event handlers without cleanup.
- When adding a new mutation, define whether it is optimistic and how rollback works.
- `@tanstack/react-query` is installed but not adopted. Do not introduce it piecemeal without an approved plan; either adopt it consistently in a dedicated task or keep the existing pattern.
- Do not store server data in multiple unsynchronized places.

### 4.3 Components and Styling

- Prefer semantic HTML (`button`, `a`, `form`) over clickable `div`/`span`.
- Every icon-only control needs an `aria-label` and keyboard support.
- Provide meaningful `alt` text; decorative images use `alt=""`.
- Use `cn()` for conditional classes.
- Reuse the color tokens in `index.css`; do not hard-code new palettes.
- Mobile-first: verify at ~375 px, tablet, and desktop widths.
- Do not add large UI dependencies for a single component.

### 4.4 Realtime

- Access the socket through `useNotify()`; do not create ad-hoc Socket.IO clients.
- Always remove listeners in the effect cleanup, including every event name you add.
- Guard against a `null` socket while connecting.
- Do not assume event ordering; use IDs and deduplication.

### 4.5 Errors and Feedback

- Show server-provided messages when safe; otherwise use a generic message.
- Never leave a loading state stuck after an early return (a current bug in comment input).
- Add an error boundary at the app shell before shipping significant new UI.
- Avoid `alert`/`confirm` for new flows; use the existing dialog/popup patterns.

## 5. Testing Requirements

### Current state

- Backend unit tests exist for auth email flows, calls, messaging, notifications, post privacy, post likes, profiles, highlights, settings, uploads, and preference enforcement (`npm test`, 79 passing). Frontend unit tests cover call audio-output, message-timeline, and post-privacy helpers (`npm test`, 21 passing). There are no component/browser tests. The backend suite uses Node's test runner via `tsx`. CI runs both suites plus formatting, linting, typechecking, builds, and actionlint; `security.yml` runs CodeQL, Gitleaks, dependency review, and high-severity audits.

### Minimum bar for new work

1. **Backend business logic:** unit tests for services/policies (validation, authorization, state transitions).
2. **API behavior:** integration tests for new/changed endpoints (success, 400, 401, 403, 404, 409).
3. **Socket behavior:** authentication/authorization tests for signaling and call events.
4. **Frontend:** component tests for critical flows (login, create post, comment, friend action, notification render), and at least one end-to-end happy path when an e2e runner exists.

Recommended stack (install only as part of an approved testing task):

- Backend: Vitest + Supertest + `mongodb-memory-server` (or a dedicated test database).
- Frontend: Vitest + React Testing Library + MSW.
- E2E: Playwright.

Test rules:

- Tests must be deterministic and independent.
- Never use production credentials or real Cloudinary/SMTP in tests; inject fakes.
- Cover the negative path, not just the happy path.
- A bug fix should include a regression test when feasible.
- Do not claim tests pass unless they were run.

## 6. Security Requirements

- Never log or commit secrets, cookies, JWTs, passwords, or `.env` values.
- Do not add an endpoint without authentication/authorization unless it is intentionally public and documented.
- Validate and escape user input used in regex, queries, HTML, or redirects.
- Enforce upload MIME/size limits.
- Use `httpOnly` cookies; do not move JWTs into `localStorage`.
- Do not add `Access-Control-Allow-Origin: *` with credentials.
- Treat dependency additions as a security decision; check maintenance and necessity.
- Report suspected vulnerabilities in the PR description rather than silently working around them.
- Pin third-party GitHub Actions to full commit SHAs, declare least-privilege workflow permissions, and never use `pull_request_target`.
- Do not bypass, skip, or `continue-on-error` required CI/security checks.

## 7. Git and Commit Conventions

The existing history is informal. For new work:

- Use Conventional Commit prefixes: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `security:`.
- Keep commits scoped to one logical change.
- Never commit `node_modules`, `dist`, `.env`, uploaded media, or editor files.
- Do not rewrite shared history without explicit approval (especially to purge committed uploads).
- Do not mix the in-progress TypeScript migration with feature work.
- Reference the roadmap task ID in the commit body when applicable, e.g. `P0-02`.

## 8. Pull Request Checklist

- [ ] Scope matches the task; no unrelated refactors.
- [ ] Backend `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] Frontend `npm run format:check`, `npm run lint`, `npm test`, and `npm run build` pass (or pre-existing warnings are documented and not worsened).
- [ ] `npm audit --audit-level=high` passes in both apps when dependencies changed.
- [ ] New/changed behavior has tests, or the PR explains why not.
- [ ] Authorization checked server-side.
- [ ] Validation covers malformed and missing input.
- [ ] Loading/empty/error states handled.
- [ ] API changes reflected in `docs/API.md`.
- [ ] Schema/index changes reflected in `docs/DATABASE.md`.
- [ ] Feature status changes reflected in `docs/FEATURES.md`.
- [ ] Workflow changes validated with actionlint and documented in `docs/CI-CD.md`.
- [ ] No secrets, uploads, or build output added.
- [ ] Manual verification steps listed with results.
- [ ] Known limitations and follow-ups listed.

## 9. Definition of Done

A task is done only when:

1. The approved scope is implemented.
2. The code follows the layering and conventions above.
3. Typecheck/lint/build pass.
4. Relevant tests exist and pass (or a documented exception is approved).
5. Security and authorization were considered explicitly.
6. Documentation was updated.
7. The final report states what changed, how it was verified, and what remains.

## 10. What Not to Do

- Do not rewrite the app or swap frameworks/ORMs/state libraries without an approved architectural decision.
- Do not “fix” the README by implementing every claim in one change.
- Do not add dependencies for problems already solved by existing utilities.
- Do not bypass the repository/service layering “just this once.”
- Do not change committed API paths or response shapes without checking all consumers.
- Do not assume a feature works because a dependency or UI control exists.
