# Social Media App

[![CI](https://github.com/aabhushanCD/social-media/actions/workflows/ci.yml/badge.svg)](https://github.com/aabhushanCD/social-media/actions/workflows/ci.yml)
[![Security](https://github.com/aabhushanCD/social-media/actions/workflows/security.yml/badge.svg)](https://github.com/aabhushanCD/social-media/actions/workflows/security.yml)

A full-stack social networking application built with the MERN-style stack: **React + Vite** on the frontend and **Express + TypeScript + MongoDB** on the backend, with Socket.IO for realtime features and Cloudinary for media storage.

> **Project status: prototype / early MVP.** The core social loop works, but the app is not production-hardened. Several features described in older versions of this README were never implemented, and some implemented features have known limitations. See [docs/FEATURES.md](docs/FEATURES.md) for the verified, as-built feature inventory.

The UI currently uses the working names **Gen-Z**, **Hell'O**, and **Smart Learn** in different places. Branding is not finalized.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Implemented Features](#implemented-features)
- [Known Limitations](#known-limitations)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Testing and CI](#testing-and-ci)
- [Security Notice](#security-notice)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Users can create an account, publish text/media posts, browse an infinite feed, like and comment on posts, manage friends, exchange one-to-one messages, receive realtime notifications, and view/edit profiles with highlights.

The backend follows a modular architecture:

```txt
router -> auth/multer middleware -> controller -> service/policy -> repository -> Mongoose
```

Shared services provide error handling, transactions, media uploads, realtime emits, and an in-process event bus for notifications.

The frontend is organized by feature:

```txt
src/features/{auth,profile,post,comment,friend,message,notification,search,settings}
```

For a deeper explanation, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/CODEBASE_GUIDE.md](docs/CODEBASE_GUIDE.md).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, Tailwind CSS 4 |
| UI | shadcn-style components, Radix UI, lucide-react, sonner |
| HTTP client | axios |
| Realtime client | socket.io-client |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB with Mongoose 8 |
| Realtime server | Socket.IO 4 |
| Authentication | JWT in an httpOnly cookie, bcrypt |
| Media | multer + Cloudinary |
| Email | nodemailer with configurable SMTP (`SMTP_*`, `MAIL_FROM`); JSON preview in dev when unset |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

---

## Implemented Features

The following work end-to-end on the happy path:

### Authentication

- Register, login, logout, and session check (`/api/auth/me`).
- Cookie-based JWT authentication with protected frontend routes; `tokenVersion` revocation after password/email changes.
- Email verification on signup, resend, and a post-login banner for unverified accounts.
- Single-use, expiring password-reset links and a verified email-change flow.
- **Production delivery requires `SMTP_*`/`MAIL_FROM` credentials.** Without `SMTP_HOST`, non-production logs the email link instead of sending it.

### Profiles

- View your own profile and other users' profiles.
- Edit name, bio, and avatar.
- Create, view, and delete story-style profile highlights from your own image/video posts.

### Posts and Feed

- Create text/media posts (up to 10 files) with Public, Friends, or Only me visibility.
- Reverse-chronological feed filtered by post visibility, with infinite scroll.
- Like/unlike posts with optimistic UI.
- Edit your own post text and visibility.
- Delete your own posts.
- Comment with text and/or an image.
- Edit, delete, and like comments (ownership enforced by the API).
- Structured comment composer and comment list with avatars, image previews, optimistic likes, and ownership-aware menus.
- Post detail page at `/post/:postId` with inline comments; profile grids and post timestamps link to it.

### Friends

- Send friend requests.
- Accept requests.
- View friends, pending requests, and other users.
- Consistent friend cards with working Add/Accept states and profile links.
- Add Friends excludes people who are already friends or have a pending request.
- Home network sidebar with real friend/request counts, inline request acceptance, and suggestions from existing users.

### Messaging and Calls

- One-to-one text/media messaging.
- Messenger-style message deletion for one user or everyone.
- Inline call history in the chat thread.
- Realtime message delivery and deletion via Socket.IO.
- One-to-one audio and video calls between friends.
- Incoming/outgoing/active call UI, mute, camera toggle, camera switching, call timers, and call cleanup.
- Call signaling is authenticated and restricted to the call participants.
- Full-screen messenger. A mini-chat component exists in the codebase but is not mounted in the current navbar.

### Notifications

- Persisted notifications for post likes and comments.
- Real-time notification popup and notification page with live unread badge.
- All/Unread filters, date groups, mark-as-read, mark-all-read, per-item delete, clear-all, and links to post details.

### Search

- Search other users by name from the navbar.

### UI

- Responsive layout with desktop sidebars and mobile navigation.
- Post skeletons and basic empty states.
- Toast feedback via sonner.

---

## Known Limitations

These are **not** implemented, are incomplete, or are currently broken. Do not rely on them:

| Area | Status |
|---|---|
| Post editing | Owner-only dialog edits text and visibility; clearing text on a media post is not supported |
| Audio/video calls | Core flow implemented; inline call history appears in chat, TURN is required for restrictive networks, output routing is browser-dependent, and real-device/automated testing is pending |
| Remove/decline/block friends | Not implemented (block is schema-only) |
| Post privacy (Public/Friends/Only Me) | Implemented across feed, profile, search, detail, comments, and likes; “Followers” maps to Friends |
| Hashtags, mentions, trending posts | Not implemented (the former hard-coded trend panel was removed) |
| Saved/bookmarked posts | Not implemented (icon only) |
| Typing indicators, read receipts, online status | Not implemented |
| Settings | Account, privacy, security, and notification pages are functional; password reset/change and email change revoke older sessions; 2FA and account deletion are not implemented |
| Dark mode | CSS tokens exist, but there is no theme toggle |
| Refresh tokens, roles/admin | Not implemented (email verification is implemented) |
| Rate limiting, input sanitization, CSRF protection | Auth routes have in-memory throttling; no global limiter, sanitization, or CSRF protection |
| Automated tests | Backend unit tests (79) and frontend helper tests (21) exist; no component/browser/WebRTC tests yet |
| CI | Backend and frontend checks plus CodeQL, Gitleaks, dependency review, and high-severity audits (`.github/workflows/ci.yml`, `security.yml`) |

The full list, including per-feature implementation details and improvement notes, is in [docs/FEATURES.md](docs/FEATURES.md). Known technical debt is tracked in [docs/TECHNICAL_DEBT.md](docs/TECHNICAL_DEBT.md).

---

## Project Structure

```txt
social-media/
├── .github/
│   ├── workflows/ci.yml          # Backend/frontend checks + workflow lint
│   ├── workflows/security.yml    # CodeQL, Gitleaks, dependency review, audit
│   └── dependabot.yml
├── Backend/
│   ├── index.ts                 # Express composition root
│   ├── socketIo.ts              # HTTP server, Socket.IO, cookie JWT auth
│   ├── constant.ts              # CORS allowlist
│   ├── tsconfig.json
│   └── src/
│       ├── config/              # env accessors
│       ├── db/                  # Mongo connection
│       ├── middleware/          # multer
│       ├── modules/             # auth, users, posts, friends, messages, notifications, search
│       ├── shared/              # auth, db, errors, events, http, media, realtime, types, validation
│       └── util/                # Cloudinary helpers
├── frontend/
│   └── src/
│       ├── api/                 # axios instance
│       ├── components/          # layout, nav, UI kit, skeletons
│       ├── features/            # auth, profile, post, comment, friend, message, notification, search, settings
│       ├── routes/              # route definitions and guards
│       └── utils/               # API URLs, time formatting, initials
├── docs/                        # architecture, API, database, features, roadmap, etc.
├── AGENTS.md                    # AI agent operating contract
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- MongoDB (Atlas or a local deployment)
- A Cloudinary account for media uploads
- SMTP credentials for verification, reset, and email-change delivery (without them, non-production logs the links)

### 1. Clone the repository

```bash
git clone https://github.com/aabhushanCD/social-media
cd social-media
```

### 2. Backend

```bash
cd Backend
npm install
```

Create `Backend/.env` using `Backend/.env.example` as a template (see [Environment Variables](#environment-variables)).

```bash
npm run dev
```

The API starts on `http://localhost:8000` by default. Ensure `Backend/public/uploads` exists; multer writes temporary files there before uploading to Cloudinary.

### 3. Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Vite serves the app on `http://localhost:5173` (or the next available port). The frontend selects its API and socket URLs in `frontend/src/utils/constants.js`:

- `localhost` → `http://localhost:8000`
- any other hostname → the hard-coded production backend URL

Update that file (or refactor it to use Vite environment variables) before deploying to a different backend.

### 4. CORS

The backend allowlist is built from `CLIENT_URL_1` through `CLIENT_URL_9` in `Backend/constant.ts`. Add every frontend origin you use, including the Vite dev origin, with the scheme (for example `http://localhost:5173`).

---

## Environment Variables

Never commit real values. Use `Backend/.env.example` as the template.

### Backend (`Backend/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs access tokens |
| `PORT` | No | API port (defaults to `8000`) |
| `NODE_ENV` | Recommended | Controls cookie `secure`/`sameSite` behavior and SMTP preview fallback |
| `CLIENT_URL` | Yes (app URLs) | Base URL used to build verification/reset/email-change links; falls back to `CLIENT_URL_1` |
| `APP_NAME` | No | Product name in auth emails (defaults to `Hello's`) |
| `CLIENT_URL_1` … `CLIENT_URL_9` | Yes | Allowed CORS/socket origins |
| `SMTP_HOST` | Yes for real email | SMTP server host; if missing in production the mailer throws |
| `SMTP_PORT` | No | SMTP port (defaults to `587`; `465` forces TLS) |
| `SMTP_SECURE` | No | `true` for implicit TLS; also inferred from port `465` |
| `SMTP_USER` / `SMTP_PASS` | If required by host | SMTP credentials |
| `MAIL_FROM` | No | From header (defaults to a local no-reply identity) |
| `API_KEY` | Yes for uploads | Cloudinary API key |
| `API_SECRET_KEY` | Yes for uploads | Cloudinary API secret |
| `CLOUD_NAME` | Yes for uploads | Cloudinary cloud name |

### Frontend

The frontend does not currently read environment variables. API/socket URLs are hard-coded in `frontend/src/utils/constants.js`.

---

## Available Scripts

### Backend (`Backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start with `tsx watch` |
| `npm run format:check` | Verify Prettier formatting |
| `npm run lint` | Run oxlint |
| `npm run typecheck` | Type-check without emitting |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |
| `npm test` | Run backend unit tests with the Node test runner |
| `npm run backfill:auth-email` | Mark existing users verified and normalize emails |
| `npm run backfill:post-privacy` | Set missing/invalid post visibility to public |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start Vite with `--host` |
| `npm run format:check` | Verify Prettier formatting |
| `npm run lint` | Run ESLint |
| `npm test` | Run frontend helper tests with the Node test runner |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |

---

## Deployment

The repository is configured for:

- **Frontend:** Vercel. `frontend/vercel.json` rewrites all routes to `/` for SPA routing.
- **Backend:** Render. Set the root directory to `Backend/`. Build with `npm ci && npm run build`; `npm start` also runs a prestart build so `dist/index.js` exists even if the host only installs dependencies.
- **Database:** MongoDB Atlas. Friend-request operations use transactions, so the deployment must be a replica set (Atlas normally is).
- **Media:** Cloudinary.

Deployment checklist:

1. Set all backend environment variables in the hosting provider.
2. Add the deployed frontend origin to `CLIENT_URL_*` and set `CLIENT_URL` to the public app URL (used in email links).
3. Configure `SMTP_*`/`MAIL_FROM` and verify a test verification/reset email; without `SMTP_HOST`, production mail throws.
4. Run `npm run backfill:auth-email` once against the production database to mark existing users verified and normalize emails.
5. Run `npm run backfill:post-privacy` once to mark existing posts public.
6. Set `NODE_ENV=production` so cookies use `secure`/`SameSite=None`.
7. Update `frontend/src/utils/constants.js` if the backend URL changes.
8. Verify CORS and the auth cookie across domains.
9. Do not deploy uploaded files from `Backend/public/uploads/`; production media lives in Cloudinary.

---

## Documentation

| Document | Contents |
|---|---|
| [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Purpose, status, modules, stack |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, flows, decisions, constraints |
| [docs/CODEBASE_GUIDE.md](docs/CODEBASE_GUIDE.md) | File map, patterns, where to add code |
| [docs/FEATURES.md](docs/FEATURES.md) | Verified feature inventory and gaps |
| [docs/DATABASE.md](docs/DATABASE.md) | Schemas, relationships, indexes, lifecycles |
| [docs/API.md](docs/API.md) | REST endpoints, responses, socket events |
| [docs/DEVELOPMENT_GUIDELINES.md](docs/DEVELOPMENT_GUIDELINES.md) | Coding, testing, git, PR rules |
| [docs/TECHNICAL_DEBT.md](docs/TECHNICAL_DEBT.md) | Known debt and remediation |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Prioritized P0–P3 work with acceptance criteria |
| [docs/CI-CD.md](docs/CI-CD.md) | Workflows, checks, security scanning, branch protection, deployment |
| [docs/AI_DEVELOPMENT_WORKFLOW.md](docs/AI_DEVELOPMENT_WORKFLOW.md) | AI-assisted development workflow and prompts |
| [docs/calling/README.md](docs/calling/README.md) | Audio/video calling architecture, protocol, and test strategy |
| [AGENTS.md](AGENTS.md) | Short operating contract for AI agents |

If this README and the docs disagree, the docs are the verified source of truth.

---

## Testing, CI, and Security

- Backend tests: `cd Backend && npm test` (79 unit tests covering auth email, calls, messaging, notifications, post privacy/likes, profiles, highlights, settings, and uploads).
- Backend checks: `cd Backend && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`.
- Frontend checks: `cd frontend && npm run format:check && npm run lint && npm test && npm run build` (21 helper tests; ESLint currently reports 0 errors and 8 warnings).
- CI (`.github/workflows/ci.yml`) runs those checks for both apps plus actionlint. Security (`.github/workflows/security.yml`) runs CodeQL, Gitleaks, dependency review on PRs, and `npm audit --audit-level=high` for both apps.
- `npm ci` and Node.js 22+ are required; both lockfiles are committed.

There are still no frontend component tests, backend HTTP/socket integration tests, or browser/WebRTC end-to-end tests. See `docs/CI-CD.md` for the gates and `docs/calling/TESTING_STRATEGY.md` for the required manual/device matrix. Setup, triggers, troubleshooting, and manual branch-protection steps are in [`docs/CI-CD.md`](docs/CI-CD.md).

---

## Security Notice

This project is a prototype and **should not be exposed publicly without the P0 security work**:

- Socket.IO now authenticates the cookie JWT; call signaling is participant-scoped.
- Calling requires a configured TURN server for reliable connectivity across restrictive networks.
- Uploads validate MIME type and size; legacy media cleanup and production verification remain.
- Auth emails need real SMTP credentials before users can receive them; reset/verification/email-change responses are generic.
- Auth routes have in-memory rate limiting; there is no global limiter, CSRF protection, or security-header configuration.
- JWTs are revoked on password reset/change and email change via `tokenVersion`, but logout does not revoke them and there is no refresh flow.
- Some user-list endpoints expose email addresses.

See [docs/TECHNICAL_DEBT.md](docs/TECHNICAL_DEBT.md) and the P0 section of [docs/ROADMAP.md](docs/ROADMAP.md) for details and fixes.

---

## Roadmap

Work is prioritized as:

- **P0:** Security and verification foundations (socket auth, uploads, auth hardening, CI).
- **P1:** Essential functionality and architecture (validation, pagination, privacy, friend lifecycle, notifications, post detail, settings).
- **P2:** UX and product improvements (bookmarks, hashtags, typing/read/presence, inbox, moderation).
- **P3:** Advanced features (stories, groups, AI captions, analytics, scale-out infrastructure).

The full task list with acceptance criteria, dependencies, and testing requirements is in [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Contributing

This is a personal project, but issues and pull requests are welcome.

Before contributing:

1. Read [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [docs/DEVELOPMENT_GUIDELINES.md](docs/DEVELOPMENT_GUIDELINES.md).
2. Keep changes scoped; do not mix refactors with feature work.
3. Run backend and frontend format/lint/typecheck/test/build checks.
4. Do not commit `.env`, credentials, uploaded media, `dist/`, or `node_modules`.
5. Update the relevant documentation when behavior or contracts change.

---

## License

See [LICENSE](LICENSE).
