# Project Overview

> Status: living document. Last verified against source: 2026-11-28.
> Read this together with `docs/FEATURES.md`, `docs/ARCHITECTURE.md`, and `AGENTS.md`.

## 1. Purpose

This repository is a full-stack social networking web application. Users can:

- create accounts and sign in with cookie-based JWT authentication;
- publish text/media posts and browse an infinite-scrolling feed;
- like posts and comment on them (text or image);
- send, accept, and list friend requests;
- exchange one-to-one real-time messages;
- receive real-time notifications for likes and comments;
- view and edit profiles, including profile highlights;
- search for other users.

The product has appeared under the names **Gen-Z** (navigation logo), **Hell'O** (page metadata), and **Smart Learn** (share text). There is no single canonical brand name in the code. Treat branding as undecided.

## 2. Target Users

The UI and copy target consumer social users (the "Gen-Z" branding, emoji-heavy empty states, mobile-first navigation, media-first feed). There is no organization/team, role, or admin concept in the implementation.

## 3. Current Status

**Maturity: prototype / early MVP.** The core social loop works, but production hardening, account recovery delivery, tests, and several advertised features are missing.

Critical current-state facts:

- The Backend JavaScript → TypeScript migration is **committed**. `Backend/npm run typecheck` passes.
- The Frontend remains JavaScript/JSX (one `.ts` utility file).
- Backend call/message/post/settings unit tests and frontend helper tests exist. Frontend component/browser/WebRTC tests are still missing.
- CI now runs backend typecheck/build/test and frontend lint/build/test.
- The root `README.md` describes many features that are not implemented. Use `docs/FEATURES.md` as the source of truth, not the README.
- User-uploaded media files are committed under `Backend/public/uploads/`. Do not add more.
- No `docs/` directory existed before this documentation set.

## 4. Core Functionality

| Area | What exists | Maturity |
|---|---|---|
| Authentication | Register, login, logout, session check, password-reset flow | Core works; reset email is not production-ready |
| Profiles | Own/other profile, bio, avatar, highlights | Basic; friend count and highlight management incomplete |
| Posts | Create, edit, feed, post privacy, like, delete, comments | Basic; hashtags/bookmarks absent; Cloudinary URLs are not private |
| Friends | Send/accept/list requests and friends | Basic; remove/decline/block absent |
| Messaging | 1:1 text/media messages, inline call history, soft deletion, realtime delivery | Basic; no unread/typing/read receipts |
| Calls | 1:1 audio/video calls between friends, mute/camera controls, timeouts, persistence, inline history | Core works; TURN and automated/real-device tests pending |
| Notifications | Like/comment persistence + shared popup/page provider | Basic; mark-read/delete/clear-all wired; pagination and extra event types pending |
| Search | User search | Basic; regex unsafe; post search API has no UI |
| Settings | Account, privacy, security, and notification pages with persisted preferences | Functional; session revocation and account deletion pending |

## 5. Main Modules

### Backend (`Backend/`)

Factory-wired feature modules under `src/modules/`:

- `auth` - registration, login, logout, session, email verification, password reset, verified email change, SMTP mailer, hashed auth tokens.
- `users` — user model, profile routes/service, highlights, user mapper.
- `posts` — posts, comments, likes, feed, search, deletion.
- `friends` — relationship state, requests, accept/list.
- `messages` — 1:1 conversations and media messages.
- `notifications` — persistence, realtime emission, event subscribers.
- `calls` — authenticated audio/video signaling, call registry, lifecycle, timeouts, persistence.
- `search` — user/post search facade.

Shared infrastructure under `src/shared/`: auth middleware, DB transactions, errors, event bus, HTTP helpers, media service, realtime service, types, validation.

Entry points: `Backend/index.ts` (Express app and module wiring), `Backend/socketIo.ts` (HTTP server + Socket.IO), `Backend/constant.ts` (CORS allowlist).

### Frontend (`frontend/`)

Feature-oriented React app under `src/`:

- `features/auth` — forms, pages, auth context, auth service.
- `features/profile` — own/other profile, edit modal, highlights, posts grid.
- `features/post` — feed cards, create modal, post service.
- `features/comment` — comment modal, input, comment list.
- `features/friend` — tabs, request/add/all-friend cards.
- `features/message` — messenger list, chat box, inputs.
- `features/notification` — socket provider, popup, notification page.
- `features/call` — call provider, WebRTC/media lifecycle, incoming/active call UI.
- `features/search` — user search result item and service.
- `features/settings` — settings layout + account/privacy/security/notification pages.
- `components/` — layout, nav bars, sidebars, call UI, WebRTC screen, shared UI kit (`components/ui`).

## 6. Technology Stack

### Backend

| Concern | Technology | Version (package.json) |
|---|---|---|
| Runtime | Node.js | CI uses 22.x |
| Language | TypeScript | ^7.0.2 |
| Dev runner | tsx | ^4.23.15 |
| HTTP | Express | ^5.1.0 |
| Database | MongoDB via Mongoose | ^8.18.1 |
| Realtime | Socket.IO | ^4.8.1 |
| Auth | jsonwebtoken + bcrypt | ^9.0.2 / ^6.0.0 |
| Cookies | cookie-parser | ^1.4.7 |
| Uploads | multer + Cloudinary | ^2.0.2 / ^2.7.0 |
| Email | nodemailer | ^10.6.3 |
| CORS | cors | ^2.8.5 |

### Frontend

| Concern | Technology | Version |
|---|---|---|
| UI | React + React DOM | ^19.1.1 |
| Build | Vite | ^7.1.6 |
| Routing | react-router-dom | ^7.9.1 |
| Styling | Tailwind CSS 4 + tw-animate-css | ^4.3.5 |
| UI kit | shadcn-style components + Radix | radix-ui ^1.4.3 |
| Icons | lucide-react | ^0.544.0 |
| HTTP | axios | ^1.12.2 |
| Realtime | socket.io-client | ^4.8.4 |
| Toasts | sonner | ^2.0.7 |
| Data fetching | @tanstack/react-query (installed, unused) | ^5.90.21 |
| Analytics | @vercel/speed-insights | ^2.0.0 |

## 7. Running Locally

Prerequisites: Node.js 22+, MongoDB (Atlas or local), Cloudinary account for media uploads.

```bash
# Backend
cd Backend
npm install
npm run dev            # tsx watch index.ts
npm run format:check   # Prettier
npm run lint           # oxlint
npm run typecheck      # tsc --noEmit
npm test               # 79 unit tests
npm run build          # tsc -> dist/
npm start              # node dist/index.js

# Frontend
cd frontend
npm install
npm run dev            # vite --host
npm run format:check   # Prettier
npm run lint           # eslint .
npm test               # 21 helper tests
npm run build          # vite build
```

CI runs the same commands; see `docs/CI-CD.md`.

The frontend chooses its API base URL in `frontend/src/utils/constants.js`: `localhost` uses `http://localhost:8000`, any other hostname uses the hard-coded Render URL. This file must be reviewed before any deployment change.

## 8. Environment Variables

Names only. Never commit values or copy real credentials into documentation.

Backend (`Backend/.env`, example in `.env.example`):

- `CLIENT_URL_1` … `CLIENT_URL_9` — CORS/socket allowed origins (only `_1` is documented in the example).
- `PORT` — defaults to `8000` in code but is absent from `.env.example`.
- `NODE_ENV` — controls cookie `secure`/`sameSite`.
- `MONGO_URI`
- `JWT_SECRET`
- `API_KEY`, `API_SECRET_KEY`, `CLOUD_NAME` — Cloudinary credentials.
- `UPLOAD_MAX_IMAGE_MB`, `UPLOAD_MAX_VIDEO_MB`, `UPLOAD_MAX_POST_FILES` — upload limits (defaults: 10 MB, 50 MB, 10 files).

Auth mail uses configurable SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). In development without `SMTP_HOST`, the mailer uses a JSON transport and logs the link; production throws if `SMTP_HOST` is missing.

Frontend:

- No `.env` usage. `VITE_*` variables are not read; the API URL is hard-coded as described above.

## 9. Documentation Map

| Document | Use it for |
|---|---|
| `docs/ARCHITECTURE.md` | System design, data flow, module wiring, decisions |
| `docs/CODEBASE_GUIDE.md` | Where files live, naming, patterns, where to add code |
| `docs/FEATURES.md` | As-built feature inventory and gaps |
| `docs/DATABASE.md` | Schemas, relationships, indexes, data rules |
| `docs/API.md` | Endpoint and socket-event reference |
| `docs/DEVELOPMENT_GUIDELINES.md` | Coding, testing, git, PR rules |
| `docs/TECHNICAL_DEBT.md` | Known debt with evidence and remediation |
| `docs/ROADMAP.md` | Prioritized work with acceptance criteria |
| `docs/AI_DEVELOPMENT_WORKFLOW.md` | How AI agents execute tasks safely |
| `docs/calling/README.md` | Audio/video calling architecture, protocol, and testing |
| `AGENTS.md` | Short operational contract for AI agents |

## 10. What This Project Is Not (Yet)

- Not test-covered.
- Not CI-verified.
- Not safe to expose publicly without fixing upload validation, auth rate limiting, CSRF/security headers, and password-reset delivery. Socket.IO is now cookie-authenticated.
- Not consistent with its README feature claims.
- Not horizontally scalable in its current single-process Socket.IO/event-bus design.
