# Codebase Guide

> Practical map of the repository. Read this before creating files or searching for a feature.

## 1. Top-Level Layout

```txt
social-media/
├── .github/
│   ├── workflows/ci.yml             # Backend/frontend checks + actionlint
│   ├── workflows/security.yml       # CodeQL, Gitleaks, dependency review, audit
│   └── dependabot.yml
├── Backend/
│   ├── index.ts                     # Express composition root + server start
│   ├── socketIo.ts                  # HTTP server, Socket.IO, cookie JWT auth
│   ├── constant.ts                  # CORS allowlist
│   ├── tsconfig.json                # NodeNext, strict, rootDir ".", outDir "dist"
│   ├── package.json                 # dev/build/start/typecheck scripts
│   ├── .env.example                 # partial environment template
│   ├── dist/                        # build output (gitignored)
│   ├── public/uploads/              # local upload staging + committed historical files
│   └── src/
│       ├── config/env.ts            # required env accessors
│       ├── db/ConnectDb.ts          # Mongoose connection
│       ├── middleware/multer.ts     # disk storage upload middleware
│       ├── modules/                 # auth, users, posts, friends, messages, notifications, search
│       ├── shared/                  # auth, db, errors, events, http, media, realtime, types, validation
│       ├── types/express.d.ts       # Request.userId / Request.user augmentation
│       └── util/cloudinary.ts       # upload/delete helpers
├── frontend/
│   ├── index.html                   # SEO/meta, root div
│   ├── vite.config.js               # React + Tailwind plugins, "@" alias
│   ├── eslint.config.js             # ESLint flat config
│   ├── components.json              # shadcn config (new-york, JS not TSX)
│   ├── vercel.json                  # SPA rewrite
│   └── src/
│       ├── main.jsx                 # providers + Toaster + SpeedInsights
│       ├── App.jsx                  # route shell
│       ├── api/axios.js             # shared axios instance (withCredentials)
│       ├── routes/                  # AppRoutes, ProtectedRoute, PublicRoutes
│       ├── components/              # layout, nav, sidebars, ui kit, skeletons
│       ├── features/                # auth, post, comment, friend, message, profile, notification, call, search, settings
│       ├── utils/                   # constants (API URLs, timeAgo), getInitials
│       ├── lib/utils.ts             # cn() class merge helper
│       └── socket.jsx               # unused standalone socket module
├── docs/                            # this documentation set
├── AGENTS.md                        # AI agent contract
├── README.md                        # user-facing README (contains unimplemented claims)
└── LICENSE
```

## 2. Backend Module Map

### Composition and shared infrastructure

| File | Responsibility | Notes |
|---|---|---|
| `Backend/index.ts` | Build CORS/app middleware, instantiate modules, mount routes, connect DB, listen | Single composition root |
| `Backend/socketIo.ts` | Create `http.Server` and Socket.IO; verify the `accessToken` cookie; join the verified user room | Call signaling is registered by the `calls` module |
| `Backend/constant.ts` | `allowedOrigins` from `CLIENT_URL_1..9` + one hard-coded LAN origin | Filters falsy values |
| `src/config/env.ts` | `getJwtSecret`, `getMongoUri`, `getPort` | Throws when secrets missing |
| `src/db/ConnectDb.ts` | Connect Mongoose, exit process on failure | Duplicate dotenv config |
| `src/middleware/multer.ts` | Disk storage in `public/uploads`, filename = field + timestamp + ext | No validation |
| `src/util/cloudinary.ts` | Upload, delete image, delete video | Type inference by extension |
| `src/shared/auth/verify-token.ts` | Cookie JWT verification | Distinct from socket auth |
| `src/shared/db/with-transaction.ts` | `session.withTransaction` wrapper | Requires replica set |
| `src/shared/errors/app-error.ts` | Error classes + status/code | Use these instead of `throw new Error` |
| `src/shared/events/event-bus.ts` | `new EventEmitter()` | In-process only |
| `src/shared/http/async-handler.ts` | Promise wrapper for Express | Use for every async handler |
| `src/shared/http/error-handler.ts` | 404 + normalized error JSON | Hides 5xx messages |
| `src/shared/media/media.service.ts` | Upload/delete/deleteMany facade | Injected into modules |
| `src/shared/realtime/realtime.service.ts` | Socket emits + service type exports | Injected into message/notification modules |
| `src/shared/types/*.ts` | Common, event, JWT, media, Mongo session types | Some are unused |
| `src/shared/validation/object-id.ts` | `assertObjectId` | Duplicated in `friend.validation.ts` |
| `src/types/express.d.ts` | Express request augmentation | Global declaration |

### Feature modules

| Module | Key files | Public surface |
|---|---|---|
| `auth` | `auth.controller.ts`, `auth.service.ts`, `auth.repository.ts`, `auth.mailer.ts`, `auth.routes.ts`, `auth.types.ts`, `auth.module.ts`, `auth.token.model.ts`, `auth.token.repository.ts`, `auth.tokens.ts`, `auth.email-templates.ts` | `router`, `service`, `repository`, `authTokenRepository` |
| `users` | `user.model.ts`, `user.repository.ts`, `user.service.ts`, `user.mapper.ts`, `profile.*`, `highlight.*`, `profile.module.ts` | `profileRouter`, `highlightRouter`, `profileService`, `highlightService` |
| `posts` | `post.model.ts`, `comment.model.ts`, `post.repository.ts`, `comment.repository.ts`, `post.service.ts`, `comment.service.ts`, `post.policy.ts`, `post.controller.ts`, `post.routes.ts`, `post.types.ts`, `post.module.ts` | `router`, `postService`, `commentService`, repositories |
| `friends` | `friend.model.ts`, `friend.repository.ts`, `friend.service.ts`, `friend.policy.ts`, `friend.controller.ts`, `friend.routes.ts`, `friend.mapper.ts`, `friend.validation.ts`, `friend.types.ts`, `friend.module.ts` | `router`, `service`, `repository` |
| `messages` | `message.model.ts`, `message.repository.ts`, `message.service.ts`, `message.controller.ts`, `message.routes.ts`, `message.types.ts`, `message.module.ts` | `router`, `service`, `repository` |
| `notifications` | `notification.model.ts`, `notification.repository.ts`, `notification.service.ts`, `notification.controller.ts`, `notification.routes.ts`, `notification.subscribers.ts`, `notification.types.ts`, `notification.module.ts` | `router`, `service`, `repository`, `unsubscribe` |
| `search` | `search.service.ts`, `search.controller.ts`, `search.routes.ts`, `search.types.ts`, `search.module.ts` | `router`, `controller`, `service` |
| `calls` | `call.model.ts`, `call.repository.ts`, `call.registry.ts`, `call.service.ts`, `call.socket.ts`, `call.controller.ts`, `call.routes.ts`, `call.validation.ts`, `call.module.ts` | `router`, `service`, `repository`, `registry` |

### Backend patterns

**Module factory** — every domain exports `createXModule(deps)`. Never instantiate repositories/services at import time.

**Repository/service/controller split**

- Repository: Mongoose queries, `applySession`, `.lean()` where appropriate. No HTTP.
- Service: validation, authorization, business rules, events. No `req`/`res`.
- Controller: read `req`, call service, shape response. No Mongoose.
- Policy: pure predicates/assertions for friendship rules (`friend.policy.ts`).
- Mapper: explicit DTO shaping (`user.mapper.ts`, `friend.mapper.ts`).

**Errors** — throw `ValidationError`, `NotFoundError`, `ForbiddenError`, `ConflictError`, `UnauthorizedError`. Do not return error responses from services.

**Async routes** — always wrap with `asyncHandler`.

**Transactions** — use `withTransaction` only for multi-document invariants (friendship transitions). Pass `{ session }` to repository methods.

**Imports** — TypeScript uses NodeNext, so **relative imports must end in `.js`** even though the source is `.ts`:

```ts
import { createPostService } from "./post.service.js";
```

## 3. Frontend Feature Map

| Feature | Entry components | Service | Backend dependency |
|---|---|---|---|
| Auth | `features/auth/pages/*`, `components/*Form.jsx`, `authContext.jsx` | `auth.service.js` | `/api/auth/*` |
| Profile | `MyProfile.jsx`, `OtherProfile.jsx`, `components/*` | `profile.service.js` | `/api/profile/*`, `/api/highlight/*`, `/api/post/myPost` |
| Post/feed | `components/Home.jsx`, `features/post/**` | `postService.js` | `/api/post/*` |
| Comments | `features/comment/**` | `comment.service.js` | `/api/post/*Comment*` |
| Friends | `FriendContainer.jsx`, `components/*` | `friend.service.js` | `/api/friend/*` |
| Messages | `Messanger.jsx`, `ChatBox.jsx`, `components/*` | `message.service.js` | `/api/message/*`, `/api/friend/getAllFriends` |
| Notifications | `NotificationStore.jsx`, `Notification.jsx`, `NotificationPage.jsx` | `notification.service.js` | `/api/notification` |
| Search | `NavBar/NavSearch.jsx`, `SearchUser.jsx` | `search.service.js` | `/api/auth/search` |
| Settings | `SettingLayout.jsx`, `ASidebar.jsx`, `pages/*`, `SettingsUI.jsx` | `settings.service.js` | `/api/settings/*`, `/api/profile/updateProfile`, `/api/auth/changePassword` |
| Calls | `features/call/CallProvider.jsx`, `CallOverlay.jsx`, `ChatBox.jsx` | `call.service.js` | `/api/call/*`, Socket.IO call events |

### Frontend patterns

- Feature folders contain `components/`, `pages/`, and a `<feature>.service.js`.
- Services are thin axios wrappers. They return the axios response, not `response.data`. Callers use `res.data.*` and `res.status`.
- Global auth is `useAuth()` from `features/auth/authContext`.
- The socket is `useNotify()` from `features/notification/NotificationStore`; it returns `null` until connected. Call state/media/peer handling is `useCall()` from `features/call/CallProvider`.
- UI primitives live in `components/ui`; product components use Tailwind utility classes and `lucide-react` icons.
- Path alias: `@/` maps to `src/`.
- Most components are default-exported and memoized with `React.memo`; contexts/hooks are named exports.
- Toasts use `sonner`'s `toast`.
- Environment-independent API URL selection is in `utils/constants.js` (localhost vs hard-coded production).

### Naming conventions observed

| Kind | Convention | Examples |
|---|---|---|
| Backend folders | plural domain nouns | `posts`, `friends`, `notifications` |
| Backend files | `<domain>.<layer>.ts` | `post.service.ts`, `friend.repository.ts` |
| Backend factories | `create<Domain><Layer>` | `createPostService`, `createFriendRouter` |
| Frontend feature files | PascalCase components, camelCase services | `PostContainer.jsx`, `postService.js` |
| Frontend folders | lowercase feature names | `features/message` |
| Mongoose models | PascalCase model names | `User`, `Post`, `Messenger`, `Notification` |
| API paths | verb-ish camelCase (inconsistent) | `/createPost`, `/getPostPagenation`, `/like_dislikePost` |

Inconsistencies to preserve only when required for compatibility: `getPostPagenation`, `like_dislikePost`, `meidaIndex`, `messanger` (route/folder), `sent/to`.

## 4. Reusable Utilities

### Backend

| Utility | Use |
|---|---|
| `asyncHandler(fn)` | Wrap async Express handlers |
| `AppError` subclasses | Standard error semantics |
| `assertObjectId(value, field)` | Validate route/body IDs |
| `withTransaction(work)` | Multi-document atomicity |
| `createMediaService()` | Upload/delete Cloudinary media |
| `createRealtimeService({ io })` | Emit socket events |
| `createEventBus()` | Publish domain events |
| `mapAuthUser`, `mapProfileUser`, `mapHighlights` | DTO shaping |
| `mapFriendList`, `mapRequestList` | Friend DTO shaping |

### Frontend

| Utility | Use |
|---|---|
| `api` (`src/api/axios.js`) | Authenticated axios instance |
| `cn()` (`src/lib/utils.ts`) | Merge Tailwind classes |
| `timeAgo()` (`src/utils/constants.js`) | Relative timestamps |
| `getInitials()` (`src/utils/getInitials.js`) | Avatar fallback |
| `useAuth()` | Current user, login/register/logout, loading |
| `useNotify()` | Shared socket instance |
| `Button`, `Input`, `Textarea`, `Field*`, dialogs, etc. | shadcn UI primitives |

## 5. Where to Add Things

### New backend endpoint in an existing domain

1. Add repository method if new persistence is needed.
2. Add service method with validation + authorization + `AppError`.
3. Add controller method that calls the service and returns JSON.
4. Add route with `verifyToken` and `asyncHandler` (and multer if multipart).
5. Update `docs/API.md`.
6. Add/extend tests (none exist yet; create the first ones where feasible).

### New backend domain

Create `src/modules/<domain>/` with:

```txt
<domain>.model.ts
<domain>.types.ts
<domain>.repository.ts
<domain>.service.ts
<domain>.policy.ts      (if authorization rules are non-trivial)
<domain>.controller.ts
<domain>.routes.ts
<domain>.module.ts
```

Then wire in `Backend/index.ts` and mount under `/api/<domain>`.

### New frontend feature

Create `src/features/<feature>/` with:

```txt
<feature>.service.js
components/*.jsx
pages/*.jsx        (if routed)
```

Add route(s) to `src/routes/AppRoutes.jsx`, reuse `useAuth`/`useNotify`, and add loading/empty/error states.

### New shared UI component

- Prefer `components/ui` only for generic primitives (shadcn style).
- Put product-specific UI in the relevant feature folder.
- Use `cn()` for conditional classes; do not add a second styling system.

## 6. Important Files to Read Before Changes

| Task type | Read first |
|---|---|
| Auth/session | `Backend/src/modules/auth/*`, `Backend/src/shared/auth/verify-token.ts`, `frontend/src/features/auth/*`, `frontend/src/routes/ProtectedRoute.jsx` |
| Feed/posts | `Backend/src/modules/posts/*`, `frontend/src/features/post/*`, `frontend/src/components/Home.jsx` |
| Comments | `Backend/src/modules/posts/comment.*`, `frontend/src/features/comment/*` |
| Notifications | `Backend/src/modules/notifications/*`, `Backend/src/shared/events/event-bus.ts`, `frontend/src/features/notification/*` |
| Friends | `Backend/src/modules/friends/*`, `frontend/src/features/friend/*` |
| Messages | `Backend/src/modules/messages/*`, `Backend/socketIo.ts`, `frontend/src/features/message/*` |
| Profiles | `Backend/src/modules/users/*`, `frontend/src/features/profile/*` |
| Realtime/calls | `Backend/src/modules/calls/*`, `Backend/socketIo.ts`, `frontend/src/features/call/*`, `docs/calling/*` |
| Build/deploy | `Backend/package.json`, `Backend/tsconfig.json`, `frontend/package.json`, `frontend/vercel.json`, `.github/workflows/ci.yml`, `.github/workflows/security.yml`, `docs/CI-CD.md` |

## 7. Dead, Duplicate, and Risky Code

Do not extend these without first deciding whether to remove them:

| Item | Why |
|---|---|
| `frontend/src/socket.jsx` | Unused; calls a non-function `socket()` |
| `frontend/src/components/ui/skeleton/PostSkeleton.jsx` | Duplicate of `components/Skeletons/PostSkeleton.jsx`; unused |
| `frontend/src/features/friend/friend.service.js` → `getAllFriend()` | Calls `/friend/getAllFriend/` but backend exposes `/getAllFriends`; unused |
| `frontend/src/features/settings/**` | Functional settings pages; frontend component tests are still absent |
| Backend `searchModule` vs `postController.getSearchedPost` | Duplicate post-search logic |
| Profile/highlight routes mounted under `/api/auth` and their own prefixes | Compatibility duplication |
| `Backend/src/modules/friends/friend.validation.ts` | Duplicates shared `assertObjectId` |
| `Backend/public/uploads/*` | Committed user media; must not grow |
| Root `README.md` feature list | Does not match implementation |

## 8. Commands

```bash
# Backend
cd Backend
npm run dev
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm start

# Frontend
cd frontend
npm run dev
npm run format:check
npm run lint
npm test
npm run build
npm run preview

# Repository health
npm audit --audit-level=high   # run in each app
```

CI runs all of the above in `.github/workflows/ci.yml`; security scans are in
`.github/workflows/security.yml`. See `docs/CI-CD.md` for triggers and troubleshooting.

## 9. Coding Traps

1. **Do not rename API paths casually.** The frontend hard-codes them, including misspellings and trailing slashes.
2. **`creatorId` shape varies.** It is populated in feed/single-post responses but a raw ObjectId in `createPost` and `myPost`. Frontend code must tolerate both.
3. **TypeScript imports need `.js`.** Omitting it passes some tooling but breaks NodeNext output.
4. **Do not trust client socket identity.** Socket.IO derives identity from the verified `accessToken` cookie; never add client-supplied user IDs.
5. **Transactions need a replica set.** Do not assume `withTransaction` works on a standalone local MongoDB.
6. **The event bus is not durable.** A crash loses pending notification side effects.
7. **Comments exist in two places.** Keep `Post.comments` and `Comment.postId` consistent or migrate to one source.
8. **No shared types.** Update both sides and `docs/API.md` for contract changes.
9. **Upload validation is route-specific.** New upload routes must use the shared multer policy; do not add an unvalidated path.
10. **Auth errors have two shapes.** Handle both `{message}` and `{success:false,message,code}`.
