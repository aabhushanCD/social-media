# System Architecture

> Verified against source on 2026-11-28. Describes the **implemented** system, not the README's claims.

## 1. High-Level Architecture

```mermaid
flowchart LR
    U[Browser] -->|HTTPS| FE[React SPA<br/>Vite build on Vercel]
    FE -->|REST /api + httpOnly cookie| BE[Express 5 API<br/>TypeScript on Render]
    FE <-->|Socket.IO| IO[Socket.IO server<br/>in same Node process]
    BE --> M[(MongoDB Atlas)]
    IO --> M
    BE -->|upload / destroy| CL[Cloudinary]
    BE -->|SMTP| MAIL[Configurable SMTP<br/>JSON preview when unset in dev]
```

- One Node.js process hosts both Express and Socket.IO (`Backend/socketIo.ts` creates the HTTP server and `Server`, `Backend/index.ts` mounts the app and starts listening).
- The SPA and API are separate deployments and origins.
- Media is stored in Cloudinary; local `public/uploads` is only a staging area and is not served by Express.
- Notifications use an in-process `EventEmitter`, so they do not cross process boundaries.
- Socket.IO rooms are keyed by user ID and are single-process (no Redis adapter).

## 2. Deployment Topology (as encoded in the repo)

| Component | Target | Evidence |
|---|---|---|
| Frontend | Vercel | `frontend/vercel.json` rewrites all paths to `/` for SPA routing; `@vercel/speed-insights` |
| Backend | Render | Hard-coded production URL in `frontend/src/utils/constants.js`; README states Render |
| Database | MongoDB Atlas | README; `MONGO_URI` |
| Media | Cloudinary | `src/util/cloudinary.ts` |
| CI | GitHub Actions | `.github/workflows/ci.yml` (checks) and `security.yml` (CodeQL, Gitleaks, dependency review, audit) |

No Dockerfile, Procfile, render.yaml, or infrastructure-as-code exists. Backend build output is `dist/` (`npm run build`), and `npm start` runs `node dist/index.js`.

## 3. Frontend Architecture

### 3.1 Composition

```mermaid
flowchart TD
    Main[main.jsx] --> Auth[AuthContextProvider]
    Auth --> Notif[NotificationProvider<br/>creates Socket.IO client]
    Notif --> App[App.jsx<br/>call state]
    App --> Routes[AppRoutes.jsx<br/>BrowserRouter]
    Routes --> Public[PublicRoutes]
    Routes --> Protected[ProtectedRoute]
    Protected --> Layout[Layout.jsx]
    Layout --> Navbar
    Layout --> LeftSideBar
    Layout --> Outlet[Page components]
    Layout --> RightSideBar
    Layout --> MobileNav
```

- Global state is limited to three React contexts: authentication (`features/auth/authContext.jsx`), the socket instance (`features/notification/NotificationStore.jsx`), and the call provider (`features/call/CallProvider.jsx`).
- Pages fetch data directly through feature-level service modules that wrap a shared axios instance (`src/api/axios.js`, `withCredentials: true`).
- `@tanstack/react-query` is installed but not used. There is no cache, mutation, or retry layer.
- Routes are defined centrally in `src/routes/AppRoutes.jsx`. Most pages are eagerly imported; only `NavMessanger` and `NavNotification` are lazy.
- `LeftSideBar` is rendered on all layout pages. `RightSideBar` is rendered only on `/home` and `/newsfeeds` and loads real friend/request/suggestion data from the friend APIs.
- UI primitives are shadcn-generated components in `src/components/ui`; product components are hand-written with Tailwind classes.
- Path alias `@` → `src` (`vite.config.js`, `jsconfig.json`).

### 3.2 Route Map

| Path | Component | Guard | Notes |
|---|---|---|---|
| `/home` | `components/Home.jsx` | Protected + Layout | Feed |
| `/newsfeeds` | `Home` | Protected + Layout | Duplicate feed route |
| `/profile` | `features/profile/MyProfile.jsx` | Protected + Layout | Own profile |
| `/user/profile/:Id` | `features/profile/OtherProfile.jsx` | Protected + Layout | Other profile |
| `/post/:postId` | `features/post/PostDetailPage.jsx` | Protected + Layout | Post detail with inline comments |
| `/friend` | `features/friend/FriendContainer.jsx` | Protected + Layout | Friends |
| `/notification` | `features/notification/NotificationPage.jsx` | Protected + Layout | Notification page |
| `/messanger` | `features/message/Messanger.jsx` | Protected, no Layout | Full-screen chat; calls are handled by the global provider |
| `/setting/*` | `features/settings/**` | Protected, separate layout | Account/privacy/security/notification |
| `/login`, `/signup`, `/forget-password` | Auth pages | PublicRoutes | Redirect to `/home` if authenticated |
| `/reset-password/:token`, `/check-email`, `/verify-email/:token`, `/confirm-email-change/:token` | Token/verification pages | Public | Reachable while logged in; the confirm page clears the session |
| `/reset/:id/:token` | Legacy reset notice | Public | Explains the link expired and points to `/forget-password` |
| `*` | Redirect | ProtectedRoute | Redirects to `/home` |

Dead/incorrect links exist: `/timeline` and `/account` (Navbar), `/search` (MenuBar), and an index route with `path="/home"`. Post share links now resolve to `/post/:postId`.

### 3.3 Data Fetching Pattern

```
Component -> feature service (axios) -> /api/... -> Express -> controller -> service -> repository -> Mongoose
```

Typical state handling is local `useState` + `useEffect`:

- `Home` owns feed pages and appends results.
- `Post` owns its local like array and fetched comments.
- `ChatBox` owns its message list and appends socket events.
- `FriendContainer` owns the active tab and list payload.
- `NavNotification` fetches once and passes state into the popup.

Consequences: no shared cache, duplicated loading/error logic, stale data after mutations, and several optimistic-update inconsistencies.

### 3.4 Realtime Client

`NotificationProvider` creates one Socket.IO client per authenticated user:

```js
io(SocketApi, { withCredentials: true })
```

The server verifies the JWT cookie, derives the user ID, and joins the verified room. Components subscribe directly to events:

- `CallProvider`: `call:incoming`, `call:ringing`, `call:accepted`, `call:connected`, `call:rejected`, `call:ended`, `call:missed`, `call:failed`, `call:error`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice`, socket disconnect.
- `Notification.jsx`: `notification`, `newMessageNotify`.
- `ChatBox.jsx`: `newMessage`.

See `docs/calling/` for the full protocol.

## 4. Backend Architecture

### 4.1 Layering

```mermaid
flowchart LR
    R[Router] -->|middleware: verifyToken, multer| C[Controller]
    C --> S[Service / policy]
    S --> Repo[Repository]
    Repo --> Model[Mongoose model]
    S --> Shared[Shared services<br/>media / realtime / event bus]
    S -->|emit domain event| Bus[EventEmitter]
    Bus --> Sub[Notification subscribers]
    Sub --> NS[Notification service]
    NS --> Repo
    NS --> Realtime
```

Each domain is a **factory composition root**:

```ts
createXModule({ dependencies }) => {
  repository = createXRepository({ Model })
  service = createXService({ repository, ... })
  controller = createXController({ service })
  router = createXRouter({ controller, verifyToken })
  return { router, service, repository }
}
```

`Backend/index.ts` is the single composition root. It constructs shared services once and injects them:

```mermaid
flowchart TD
    Index[index.ts] --> User[userRepository + userService]
    Index --> Event[eventBus]
    Index --> Media[mediaService]
    Index --> RT[realtimeService: io]
    Index --> AuthM[authModule]
    Index --> FriendM[friendModule]
    Index --> PostM[postModule]
    Index --> NotifM[notificationModule]
    Index --> MsgM[messageModule]
    Index --> ProfileM[profileModule]
    Index --> SearchM[searchModule]
    PostM -->|post.liked / comment.created / post.deleted| Event
    NotifM -->|subscribes| Event
    MsgM --> RT
    NotifM --> RT
```

### 4.2 Module Responsibilities

| Module | Repository | Service(s) | Controller | Router | Models |
|---|---|---|---|---|---|
| `auth` | `auth.repository.ts`, `auth.token.repository.ts` | `auth.service.ts`, `auth.mailer.ts`, `auth.tokens.ts`, `auth.email-templates.ts` | `auth.controller.ts` | `auth.routes.ts` | User, AuthToken |
| `users` | `user.repository.ts` | `profile.service.ts`, `highlight.service.ts` | `profile.controller.ts`, `highlight.controller.ts` | `profile.routes.ts`, `highlight.routes.ts` | User |
| `posts` | `post.repository.ts`, `comment.repository.ts` | `post.service.ts`, `comment.service.ts`, `post.policy.ts` | `post.controller.ts` | `post.routes.ts` | Post, Comment |
| `friends` | `friend.repository.ts` | `friend.service.ts`, `friend.policy.ts` | `friend.controller.ts` | `friend.routes.ts` | Friend |
| `messages` | `message.repository.ts` | `message.service.ts` | `message.controller.ts` | `message.routes.ts` | Messenger |
| `notifications` | `notification.repository.ts` | `notification.service.ts`, `notification.subscribers.ts` | `notification.controller.ts` | `notification.routes.ts` | Notification |
| `search` | — (delegates) | `search.service.ts` | `search.controller.ts` | `search.routes.ts` | — |
| `calls` | `call.repository.ts` | `call.service.ts`, `call.registry.ts` | `call.controller.ts` | `call.routes.ts` + `call.socket.ts` | Call |

### 4.3 Route Mounting (actual)

`Backend/index.ts` mounts:

```txt
/api/auth         authModule.router
/api/auth         profileModule.profileRouter   (duplicate mount)
/api/auth         profileModule.highlightRouter (duplicate mount)
/api/profile      profileModule.profileRouter
/api/highlight    profileModule.highlightRouter
/api/post         postModule.router
/api/friend       friendModule.router
/api/message      messageModule.router
/api/notification notificationModule.router
/api/search       searchModule.router
/api/call         callModule.router
/api/auth/search  manual POST route -> searchModule.controller.searchUsers
```

The duplicate mounts are intentional compatibility shims (the frontend calls some profile/highlight endpoints under `/auth`), but they make the API surface ambiguous. See `docs/API.md`.

### 4.4 Cross-Cutting Middleware Order

1. `cors` with allowlist from `constant.ts` and `credentials: true`.
2. `cookie-parser`.
3. `express.json({ strict: false })`, `urlencoded`, `text/plain`.
4. Route-specific `verifyToken` and `multer`.
5. `notFoundHandler` → 404 `AppError`.
6. `errorHandler` → normalized JSON error.

No helmet, rate limiter, request logger, request ID, compression, or CSRF middleware.

### 4.5 Authentication

- Login signs `{ userId, purpose: "access", tokenVersion }` with `JWT_SECRET`, expiry `1d`, and sets an httpOnly cookie `accessToken`.
- Cookie flags: `secure` and `sameSite: "none"` when `NODE_ENV === "production"`, otherwise `sameSite: "lax"`.
- `createVerifyToken` reads only the cookie, verifies the JWT, rejects non-`access` purposes, loads the user's current `tokenVersion`, and rejects stale tokens. It sets `req.userId` / `req.user`.
- Socket.IO performs its own handshake authentication: it parses the `accessToken` cookie, verifies the JWT, checks `tokenVersion`, derives `socket.data.userId`, and joins the verified user room. Client-supplied socket user IDs are ignored.
- Password reset/change and email change increment `tokenVersion`, which revokes older HTTP and Socket.IO sessions. Logout still only clears the cookie.
- Auth emails use `email_verification`, `password_reset`, and `email_change` tokens: a random 32-byte raw token is emailed, only its SHA-256 hash is stored in `AuthToken`, and tokens are single-use with a TTL index. Verification lasts 24h, reset 30m, email change 1h.
- Auth routes use an in-memory fixed-window rate limiter; it is not shared across instances.

### 4.6 Error Handling

- Services throw `AppError` subclasses (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`).
- `asyncHandler` funnels rejected promises to Express.
- `errorHandler` maps Mongoose `CastError` to 400 and duplicate key (`11000`) to 409, hides 5xx details, and returns:

```json
{ "success": false, "message": "…", "code": "…", "errors": {} }
```

- Auth middleware returns a different shape (`{ "message": "…" }`) without `success`/`code`.
- Frontend handles both via optional chaining and often falls back to generic messages.

### 4.7 Media Pipeline

```mermaid
sequenceDiagram
    participant C as Client
    participant M as Multer
    participant S as Service
    participant CL as Cloudinary
    participant DB as MongoDB
    C->>M: multipart file
    M->>M: write public/uploads/<field>-<timestamp><ext>
    M->>S: req.file(s)
    S->>CL: upload(path, resource_type inferred from extension)
    CL-->>S: secure_url, public_id, resource_type
    S->>S: unlink local temp file (success and failure)
    S->>DB: persist media metadata
```

Limitations: upload policy is validated per route (MIME, extension, size, count); legacy media uploaded before the policy may lack `publicId`/type metadata and cannot be deleted, and live Cloudinary cleanup is verified manually.

### 4.8 Realtime Service

`createRealtimeService({ io })` exposes:

- `emitNewMessage(message)` → `newMessage` to sender and receiver; `newMessageNotify` (text only) to receiver.
- `emitNotification(receiverId, notification)` → `notification` to receiver room.
- `emitToUser(userId, event, payload)` and `emitToUsers(userIds, event, payload)` → targeted call/signaling events.

Room membership is set at connection time using the JWT-derived `socket.data.userId`, never a client-supplied value.

## 5. Data Flow Scenarios

### 5.1 Login

1. `LoginForm` → `authContext.login` → `POST /api/auth/login`.
2. Controller calls `authService.login`, bcrypt-compares, signs a JWT containing `tokenVersion`, sets cookie.
3. Frontend stores `res.data.user` in context; `ProtectedRoute` renders.
4. `NotificationProvider` opens the socket with the httpOnly auth cookie (`withCredentials`).

### 5.2 Feed

1. `Home` calls `GET /api/post/getPostPagenation?page=N&limit=3`.
2. `postService.getFeed` clamps pagination (limit ≤ 50), loads the viewer's accepted friend IDs, and applies `post.policy.buildPostVisibilityFilter`.
3. The same filter is used for `countDocuments` and `find().populate("creatorId", "imageUrl name").sort({createdAt:-1}).skip().limit()`.
4. Response: `{ posts, totalPosts, hasMore, userId }`.
5. `PostContainer` renders `Post`; each `Post` owns likes and lazily loads comments.

### 5.3 Create Post

1. `CreatePost` builds `FormData` (`content`, `visibility`, repeated `media`).
2. `POST /api/post/createPost` with `upload.array("media", 10)`.
3. `postService.createPost` validates non-empty and visibility, uploads all files via `Promise.all`, maps Cloudinary results to `{type, url, publicId, thumbnail}`, persists Post with `visibility` (default `public`).
4. Controller returns `{ message, newPost }`; frontend prepends the raw post to the feed.
5. **Known issue:** the new post's `creatorId` is a plain ObjectId, not populated, so `PostHead` cannot render author name/avatar correctly until refresh.
6. Owner edits go through `EditPostDialog` → `PUT /api/post/updatePost/:postId`; the populated post replaces the feed/detail item.

### 5.4 Like + Notification

1. `PUT /api/post/like_dislikePost/:postId`.
2. Service loads post, determines liked state, `$addToSet`/`$pull` likes.
3. If newly liked and not self-like, emits `post.liked` on the event bus.
4. `notification.subscribers` creates a Notification (with `senderId` populated) and calls `realtime.emitNotification`.
5. Receiver's socket gets `notification`; `Notification.jsx` updates popup state (currently buggy).

### 5.5 Comment + Notification

1. `POST /api/post/sendComment/:postId` (optional image).
2. Comment created, pushed to `Post.comments`, re-fetched with populated creator.
3. If commenter ≠ post owner, emits `comment.created`.
4. Subscriber creates + emits a `comment` notification.

### 5.6 Friend Request

1. `POST /api/friend/sendRequest/:toId`.
2. Policy checks self-request, existing friendship, duplicate/pending requests.
3. Transaction updates actor `sentRequest` and target `receivedRequest` with `$addToSet` upserts.
4. Accept does the symmetric update: add to `allFriends`, pull from request arrays.
5. No notification event is emitted; UI does not refresh automatically after accept.

### 5.7 Messaging

1. `ChatBox` loads `GET /api/message/:receiverId` (full history, ascending).
2. Send posts multipart `text` + `media`.
3. Service validates receiver exists, uploads optional media, creates message.
4. `realtime.emitNewMessage` sends `newMessage` to both rooms and `newMessageNotify` to receiver.
5. Sender's UI relies on the socket echo to append; if the socket is down, the message is saved but not shown.

### 5.8 Audio/Video Calling

See `docs/calling/README.md` for the full calling documentation.

Current flow:

1. `ChatBox` starts an audio/video call through `CallProvider`.
2. The client emits `call:start` on the cookie-authenticated socket.
3. The backend validates friendship/busy state, creates a server `callId`, persists a ringing call, and emits `call:ringing`/`call:incoming`.
4. The receiver acquires media and creates its peer before emitting `call:accept`.
5. The caller creates the offer; offer/answer/ICE are relayed only between the two participants.
6. On `connected`, both sides show the active call UI with mute, camera toggle/switch, and end controls.
7. Reject, timeout, busy, disconnect, and end paths update the registry, persist the terminal state, and notify both users.

TURN is required for reliable connectivity across restrictive networks; it is configured via `STUN_URL`/`TURN_*` environment variables. The active-call registry is in-memory and single-instance.

## 6. Database Architecture

See `docs/DATABASE.md` for full detail. Summary:

- Seven collections: `users`, `posts`, `comments`, `friends`, `messengers`, `notifications`, `calls`.
- Relationships are ObjectId refs; `Friend` is one document per user holding four user-id arrays.
- Comments are referenced from both `Comment.postId` and `Post.comments[]`.
- Only indexes: unique `User.email`, unique `Friend.userId`, text index on `Post.content`.
- No migrations framework; Mongoose auto-index behavior is relied upon.

## 7. External Integrations

| Integration | Purpose | Failure behavior |
|---|---|---|
| MongoDB Atlas | Persistence | Server exits if initial connection fails |
| Cloudinary | Media upload/delete | Upload throws to caller; delete errors are logged and swallowed |
| SMTP (nodemailer) | Verification, reset, email-change mail | Uses `SMTP_*`/`MAIL_FROM`; in non-production with no `SMTP_HOST` it logs the link instead of sending |
| Socket.IO | Messages, notifications, call signaling | Authenticated; call history persists, but the active registry is single-process |
| Vercel Speed Insights | Frontend performance | Optional client script |

## 8. Architectural Decisions (observed, not formally recorded)

| Decision | Rationale (inferred) | Consequence |
|---|---|---|
| Factory + dependency injection per module | Testability and explicit wiring | Good separation; no framework magic |
| Repository layer over Mongoose | Isolate queries | Some services bypass it (auth repository duplicates user queries) |
| Cookie-based JWT instead of Authorization header | Simpler SPA auth | Requires CSRF strategy; Socket.IO now verifies the same cookie |
| In-process EventEmitter | Decouple notifications from post/comment services | Not durable, not multi-instance |
| Cloudinary for media | Avoid serving files from Render | Extra latency/cost; cleanup complexity |
| Visibility-filtered feed | Privacy with service-level policy | Uses a friend-ID list per feed request; hidden posts return 404 |
| Separate settings layout with responsive sidebar/tabs | UX choice | Still renders its own Navbar; could share the main app shell later |
| Frontend JavaScript despite TS backend | Migration in progress | No shared types/contracts |

## 9. Known Architectural Constraints

1. **Active calls are tracked in memory.** The call registry is single-process; multiple backend instances require a shared registry and Redis adapter. Socket identity itself is now JWT-derived.
2. **Single-process realtime.** Multiple backend instances would split rooms and event subscribers.
3. **No durable jobs.** Email, media, and notification work happens inline in requests.
4. **No API contract.** Frontend expects populated `creatorId` in some places and a raw ObjectId in others.
5. **No transaction guarantee documented.** Friend operations use `session.withTransaction`, which requires a replica set (Atlas normally provides one; local standalone MongoDB does not).
6. **No migration strategy.** Schema changes are applied by editing models; the `meidaIndex` typo is now persisted data.
7. **Two sources of truth for comments** (`Comment.postId` and `Post.comments[]`).
8. **No pagination on comments, messages, notifications, or user lists.**
9. **No observability.** Only `console.log`/`console.error`.

## 10. Safe Extension Points

- Add a new domain as `src/modules/<domain>/` with model/repository/service/controller/routes/module/types, then wire it in `index.ts`.
- Add cross-domain side effects as event subscribers instead of importing another service directly.
- Add shared validation in `src/shared/validation/` and shared types in `src/shared/types/`.
- Add frontend features under `src/features/<feature>/` with a `<feature>.service.js` and components/pages split.
- Reuse `AppError`, `asyncHandler`, `assertObjectId`, `withTransaction`, and `mediaService` rather than reimplementing them.

Do not add a second HTTP framework, ORM, state manager, or socket transport without an explicit architectural decision documented here.
