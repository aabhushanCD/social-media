# Database Documentation

> MongoDB via Mongoose 8. Verified against the model files on 2026-11-28.
> There is no migration framework and no seed script in this repository.

## 1. Overview

- Database: MongoDB (Atlas in the documented deployment).
- ODM: Mongoose.
- Connection: `Backend/src/db/ConnectDb.ts` using `MONGO_URI`; the process exits if the initial connection fails.
- Collections: `users`, `authtokens`, `posts`, `comments`, `friends`, `messengers`, `notifications`, `calls`.
- Naming: model names are PascalCase; Mongoose pluralizes collection names (`Messenger` → `messengers`).
- Timestamps: all schemas except `Friend` use `{ timestamps: true }`.
- No schema versioning, soft-delete flags, or audit fields.

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ AUTHTOKEN : owns
    USER ||--o{ POST : creates
    USER ||--o{ COMMENT : writes
    USER ||--o| FRIEND : "has graph document"
    USER ||--o{ MESSENGER : sends
    USER ||--o{ MESSENGER : receives
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ NOTIFICATION : triggers
    POST ||--o{ COMMENT : "has"
    POST ||--o{ NOTIFICATION : "about"
    COMMENT ||--o{ NOTIFICATION : "about"
    USER }o--o{ POST : likes
    USER }o--o{ COMMENT : likes
    USER }o--o{ USER : friends_with
    USER }o--o{ USER : requested
```

Notes:

- `Post.comments[]` and `Comment.postId` are two references to the same relationship (duplicate source of truth).
- `Friend` is one document per user holding four arrays of user IDs; friendship is stored symmetrically in both users' `allFriends`.
- `User.highlight[].post` references a Post; deletes are not cascaded.

## 3. Collections

### 3.1 User (`users`)

File: `Backend/src/modules/users/user.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `name` | String | required | No length/trim constraint |
| `password` | String | required | bcrypt hash, cost 10 |
| `email` | String | required, unique, lowercase, trim | Normalized on write; unique index remains case-sensitive at the index level |
| `phoneNumber` | Number | optional | Editable via `PUT /api/profile/updateProfile` (7–15 digits) |
| `imageUrl` | String | optional | Cloudinary secure URL |
| `imagePublicId` | String | optional | Set for new avatar uploads; used to destroy the previous Cloudinary asset on replacement |
| `address` | String | optional | Editable via `PUT /api/profile/updateProfile`, max 200 |
| `bio` | String | default `"This is your bio"`, max 50, trim | Editable/clearable via `PUT /api/profile/updateProfile` |
| `highlight` | Array of subdocuments | optional | See below |
| `highlight[].post` | ObjectId ref `Post` | required | Dangling after post deletion |
| `highlight[].meidaIndex` | Number | default 0, required | **Typo is persisted in production data** |
| `highlight[].type` | String | enum `image`, `video`, default `image` | Frontend always sends `image` |
| `highlight[].memo` | String | max 24, trim | No required flag at schema level (service enforces) |
| `preferences` | Subdocument | optional; normalized defaults when absent | `privacy.{profileVisibility,allowFriendRequests,messagePrivacy}`, `notifications.{likes,comments}`; written via `/api/settings/*` |
| `emailVerifiedAt` | Date | default `null` | Set by email verification; existing users are backfilled |
| `pendingEmail` | String | default `null` | Requested replacement email awaiting confirmation |
| `tokenVersion` | Number | default `0` | Included in access JWTs; incremented on password reset/change and email change to revoke older tokens |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: unique index on `email` (from `unique: true`).

### 3.2 AuthToken (`authtokens`)

File: `Backend/src/modules/auth/auth.token.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `userId` | ObjectId ref `User` | required, indexed | Token owner |
| `type` | String | enum `email_verification`, `password_reset`, `email_change`, required | Purpose-bound |
| `tokenHash` | String | required, unique, indexed | SHA-256 of the raw token; the raw value is only emailed |
| `expiresAt` | Date | required | TTL index removes expired documents |
| `usedAt` | Date | default `null` | Set when consumed; single-use |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: unique `tokenHash`, `{ userId: 1, type: 1, usedAt: 1 }`, and TTL `{ expiresAt: 1 }` with `expireAfterSeconds: 0`.

### 3.3 Post (`posts`)

File: `Backend/src/modules/posts/post.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `creatorId` | ObjectId ref `User` | **not required** | Orphan possible; populated in feed, raw in create/myPost |
| `content` | String | optional | No max length; text index |
| `visibility` | String | enum `public`, `friends`, `onlyMe`, default `public` | New posts default public; legacy posts are backfilled |
| `media` | Array of subdocuments | default `[]` | |
| `media[].type` | String | enum `image`, `video`, `audio`, required | Upload pipeline accepts only `image`/`video`; `audio` is retained for legacy compatibility |
| `media[].url` | String | required | Cloudinary secure URL |
| `media[].publicId` | String | required | Used for deletion |
| `media[].thumbnail` | String | optional | Derived as `secure_url + ".jpg"` for videos |
| `likes` | Array of ObjectId ref `User` | | Unbounded; no like timestamps, so liker ordering follows array order |
| `comments` | Array of ObjectId ref `Comment` | | Duplicated with `Comment.postId`; unbounded |
| `createdAt`, `updatedAt` | Date | timestamps | Feed sorts by `createdAt` |

Indexes: text index on `content` (`postSchema.index({ content: "text" })`).

Visibility note: feed/profile/search queries combine `visibility` with creator/friend checks. Missing/null visibility is treated as public for compatibility until `npm run backfill:post-privacy` runs. Recommended future indexes (P1-02): `{ creatorId: 1, createdAt: -1 }` and `{ visibility: 1, createdAt: -1 }`.

### 3.4 Comment (`comments`)

File: `Backend/src/modules/posts/comment.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `creatorId` | ObjectId ref `User` | required | |
| `postId` | ObjectId ref `Post` | required | No index |
| `text` | String | trim | Empty allowed at schema level; service requires text or image |
| `imageUrl` | String | optional | Cloudinary URL for new image comments |
| `imagePublicId` | String | optional | Set for new uploads; used to delete the Cloudinary asset when the comment is removed |
| `imageType` | String | enum `image`, `video`, `audio` | `image` for all new uploads; other values only from legacy/imported data |
| `likes` | Array of ObjectId ref `User` | | Unbounded |
| `replies` | Array of `{user, content, createdAt}` | optional | **Unused**: no endpoints/UI |
| `createdAt`, `updatedAt` | Date | timestamps | List sorted newest first |

Indexes: none beyond `_id`.

### 3.5 Friend (`friends`)

File: `Backend/src/modules/friends/friend.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `userId` | ObjectId ref `User` | required, **unique** | One graph document per user |
| `receivedRequest` | Array of ObjectId ref `User` | | Incoming pending requests |
| `sentRequest` | Array of ObjectId ref `User` | | Outgoing pending requests |
| `allFriends` | Array of ObjectId ref `User` | | Accepted friends (symmetric) |
| `blockedFriend` | Array of ObjectId ref `User` | | **Unused** |
| timestamps | — | — | Not enabled |

Indexes: unique index on `userId`.

### 3.6 Messenger (`messengers`)

File: `Backend/src/modules/messages/message.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `senderId` | ObjectId ref `User` | required | No index |
| `receiverId` | ObjectId ref `User` | required | No index |
| `text` | String | trim | Optional |
| `media` | String | optional | Cloudinary URL for new media messages |
| `mediaPublicId` | String | optional | Set for new uploads; delete-for-everyone destroys the asset |
| `mediaType` | String | enum `image`, `video`, `audio` | `image`/`video` for new uploads; `audio` retained for legacy compatibility |
| `deletedFor` | Array of ObjectId ref `User` | default `[]` | Per-user hidden list; filtered out of that user's conversation reads |
| `deletedForEveryone` | Boolean | default `false` | Excludes the message from all conversation reads |
| `deletedAt` | Date | default `null` | Set on delete-for-everyone |
| `deletedBy` | ObjectId ref `User` | default `null` | User who deleted for everyone |
| `createdAt`, `updatedAt` | Date | timestamps | Conversation sorted ascending |

Indexes: none beyond `_id`. Deletion filters are applied in the conversation query; pagination/index work remains.

Sidebar previews use an aggregation over the participant's visible messages: filter deleted-for-user/everyone, sort by `createdAt` descending, group by the other participant, and take the first message per peer.

### 3.7 Notification (`notifications`)

File: `Backend/src/modules/notifications/notification.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `type` | String | enum `liked`, `shared`, `comment`, `newPost`, required | `shared`/`newPost` never used |
| `senderId` | ObjectId ref `User` | required | |
| `receiverId` | ObjectId ref `User` | required | No index |
| `postId` | ObjectId ref `Post` | default `null` | |
| `commentId` | ObjectId ref `Comment` | default `null` | |
| `message` | String | trim | Human-readable text |
| `isRead` | Boolean | default `false` | UI never updates it |
| `createdAt`, `updatedAt` | Date | timestamps | Sorted newest first |

Indexes: none beyond `_id`.

### 3.8 Call (`calls`)

File: `Backend/src/modules/calls/call.model.ts`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `callId` | String | required, unique, indexed | UUID used by signaling |
| `callerId` | ObjectId ref `User` | required | |
| `receiverId` | ObjectId ref `User` | required | |
| `type` | String | enum `audio`, `video`, required | |
| `status` | String | enum `ringing`, `connecting`, `connected`, `ended`, `rejected`, `missed`, `failed` | |
| `startedAt` | Date | default now | |
| `answeredAt` | Date | default null | Set on connected |
| `endedAt` | Date | default null | |
| `endedBy` | ObjectId ref `User` | default null | Null for timeout/failure |
| `durationSeconds` | Number | default 0 | Computed from `answeredAt` |
| `reason` | String | trim, max 120 | `ended`, `rejected`, `no-answer`, `connection-timeout`, `disconnected`, `page-unload`, `media-error` |
| `createdAt`, `updatedAt` | Date | timestamps | |

Indexes: unique `{ callId: 1 }`, `{ callerId: 1, createdAt: -1 }`, `{ receiverId: 1, createdAt: -1 }`.

Conversation call history queries the pair with terminal statuses, sorted by `startedAt`. The existing caller/receiver indexes help narrow the pair; a compound `{callerId, receiverId, startedAt}` index is a future optimization if call volume grows.

## 4. Relationships and Cardinality

| Relationship | Storage | Cardinality | Cascade behavior |
|---|---|---|---|
| User → Post | `Post.creatorId` | 1:N | None on user deletion (no endpoint) |
| Post → Comment | `Comment.postId` + `Post.comments[]` | 1:N | Post delete removes comments by stored ids |
| User → Comment | `Comment.creatorId` | 1:N | None |
| User ↔ User (friends) | `Friend.allFriends` (both docs) | N:M | None |
| User ↔ User (requests) | `Friend.sentRequest` / `receivedRequest` | N:M | Pull on accept |
| User → Messenger | `senderId`/`receiverId` | 1:N each way | None |
| User → Notification | `receiverId` | 1:N | Post delete removes notifications by `postId` |
| User → Highlight | `User.highlight[].post` | 1:N | None; dangling refs after post delete |
| User ↔ Post (likes) | `Post.likes[]` | N:M | Deleted with post |
| User ↔ Comment (likes) | `Comment.likes[]` | N:M | Deleted with comment |
| User → Call | `Call.callerId` / `Call.receiverId` | 1:N each way | None; history is retained |

## 5. Indexes

### Current indexes (only these)

| Collection | Index | Source |
|---|---|---|
| `users` | `{ email: 1 }` unique | schema `unique: true` |
| `friends` | `{ userId: 1 }` unique | schema `unique: true` |
| `posts` | text index on `content` | `postSchema.index({ content: "text" })` |
| `calls` | `{ callId: 1 }` unique | schema `unique: true` |
| `calls` | `{ callerId: 1, createdAt: -1 }` | `callSchema.index(...)` |
| `calls` | `{ receiverId: 1, createdAt: -1 }` | `callSchema.index(...)` |
| `authtokens` | `{ tokenHash: 1 }` unique | schema `unique: true` |
| `authtokens` | `{ userId: 1, type: 1, usedAt: 1 }` | `authTokenSchema.index(...)` |
| `authtokens` | `{ expiresAt: 1 }` TTL | `authTokenSchema.index(...)` |

Mongoose's `autoIndex` default is `true`, so indexes are created at startup in environments that allow it. Production index creation is otherwise unmanaged.

### Recommended indexes (roadmap P1-02)

| Collection | Index | Why |
|---|---|---|
| `posts` | `{ createdAt: -1 }` | Feed sort |
| `posts` | `{ creatorId: 1, createdAt: -1 }` | Profile posts |
| `comments` | `{ postId: 1, createdAt: -1 }` | Comment list |
| `notifications` | `{ receiverId: 1, createdAt: -1 }` | Notification list |
| `notifications` | `{ receiverId: 1, isRead: 1 }` | Unread count |
| `messengers` | `{ senderId: 1, receiverId: 1, createdAt: 1 }` | Conversation query |
| `messengers` | `{ receiverId: 1, createdAt: -1 }` | Future conversation inbox |
| `users` | name search index / Atlas Search | User search (regex scan today) |

Do not add indexes speculatively without checking actual query plans; every index has write/storage cost.

## 6. Data Constraints and Validation

Schema-level validation is minimal. Business validation lives in services.

| Rule | Enforced where | Gap |
|---|---|---|
| Email required and unique | Schema | Case-sensitive; no normalization; no format validation |
| Password ≥ 8 chars | `auth.service.ts` | No complexity rules; hash cost fixed |
| Post must have content or files; visibility must be `public`/`friends`/`onlyMe` | `post.service.ts` | Content length unlimited; legacy missing visibility treated as public |
| Comment must have text or image | `comment.service.ts` | Text length unlimited |
| Message must have text or file | `message.service.ts` | Text length unlimited |
| Friend target must exist | `friend.service.ts` | Uses user service select (no password) |
| Cannot friend/accept yourself | `friend.service.ts` | — |
| Duplicate/pending request prevention | `friend.policy.ts` | — |
| Comment edit/delete authorization | `comment.service.ts` | UI exposes actions to everyone |
| Post edit/delete owner only | `post.service.ts` | Single-post read is public |
| Notification ownership | `notification.repository.ts` | Scoped by `receiverId` |
| Highlight ownership/type/memo | `highlight.service.ts` | Media index existence not checked |
| Call participants and state | `call.service.ts` | Requires MongoDB for history; active state is in-memory |
| Call type/SDP/candidate shape | `call.validation.ts` | Basic object-shape validation, not deep SDP validation |
| Call history limit | `call.repository.ts` | Latest 25; no pagination/TTL |
| ObjectId formats | `assertObjectId` helpers | Duplicated implementation |

Not enforced anywhere:

- `Post.creatorId` required.
- Referential integrity (Mongo has no FKs).
- Unique friendship pair beyond array `$addToSet`.
- Message recipient relationship/friendship.
- Content sanitization, max lengths, rate limits.
- Upload MIME/size/type.
- Email verification.

## 7. Data Lifecycle and Cascades

### Create post

1. Upload media to Cloudinary.
2. Insert Post with `creatorId`, content, visibility, media metadata.
3. No notifications are created for new posts (`newPost` enum unused).

### Delete post (`post.service.deletePost`)

Order:

1. Load post; verify owner.
2. Delete all post media from Cloudinary (errors swallowed per item).
3. `deleteMany` comments by `post.comments` ids.
4. Delete post.
5. Emit `post.deleted`; subscriber deletes notifications with `postId`.

Gaps:

- Legacy comment images without `imagePublicId` remain in Cloudinary; new uploads are deleted when the comment is removed.
- Highlights referencing the post remain as dangling refs.
- No transaction across Mongo + Cloudinary.

### Delete comment

1. Verify post/comment relationship and authorization.
2. Delete the Cloudinary asset when `imagePublicId` is present.
3. Delete comment document.
4. Pull id from `Post.comments`.
5. **No** notification cleanup; legacy images without `imagePublicId` remain.

### Delete user

No endpoint. If implemented later, it must clean posts, comments, friendships, messages, notifications, highlights, and Cloudinary assets.

### Update profile avatar

New uploads store `imagePublicId`. After `updateProfile` succeeds, the previous Cloudinary asset is destroyed; if the update fails, the newly uploaded asset is deleted. Legacy avatars without `imagePublicId` cannot be cleaned up automatically.

### Password reset

Consumes the `AuthToken` (`usedAt`), updates `User.password`, increments `tokenVersion` (invalidating older access JWTs), and clears the auth cookie. `AuthToken` documents expire via TTL. Email verification sets `emailVerifiedAt`; email change sets `email`, clears `pendingEmail`, and increments `tokenVersion`.

## 8. Transactions

Only friendship transitions use `withTransaction` (`Backend/src/shared/db/with-transaction.ts`):

- `sendRequest`: actor `sentRequest` + target `receivedRequest`.
- `acceptRequest`: both `allFriends` + request cleanup.

Requirements/risks:

- MongoDB transactions require a replica set or sharded cluster. Atlas deployments normally satisfy this; a standalone local MongoDB does not.
- Comment creation (`Comment` insert + `Post.comments` push) is **not** transactional.
- Post deletion (Cloudinary + multiple collections) is **not** transactional.
- Notification creation is best-effort and runs asynchronously after an event; failures are logged.

## 9. Migration Conventions

**Current state: none.** There is no `migrations/` folder, no migration dependency, and no documented procedure. Schema changes take effect when the model changes and the app restarts (auto-index may run).

Until a migration tool is adopted:

1. Treat every schema change as a backward-compatible, two-step deploy (add new field → migrate/backfill → remove old field).
2. Never rename a persisted field in one step. The `meidaIndex` typo must be handled with dual reads/writes plus a backfill script.
3. Announce index changes and create them deliberately on Atlas; avoid relying on startup auto-index in production.
4. Back up before destructive changes.
5. Record every manual step in the PR description and update `docs/DATABASE.md`.

Recommended future setup:

- `migrate-mongo` or a `scripts/migrations/NNNN-description.ts` convention.
- Forward-only migrations with an `up` function and an explicit verification query.
- A seed script for local development (users, friendships, posts, comments, notifications).
- CI check that models and `docs/DATABASE.md` agree.

## 10. Scale and Performance Notes

- **Unbounded arrays:** `Post.likes`, `Post.comments`, `Comment.likes`, and all four `Friend` arrays grow indefinitely. A single MongoDB document is capped at 16 MB; hot posts/users will eventually hit document-size and write-amplification limits.
- **Duplicated counts:** `Post.comments.length` is used as a count; there is no denormalized `commentCount`/`likeCount` cache.
- **Skip pagination:** feed uses `skip((page-1)*limit)` plus `countDocuments()` every request; degrades as the collection grows.
- **Full scans:** user search uses an unanchored case-insensitive regex with no index; comments/messages/notifications load all documents.
- **Populate cost:** feed populates `creatorId`; notifications populate `senderId`; comments populate `creatorId`; profile populates highlights.
- **No TTL:** notifications, password-reset state, and messages live forever.
- **No read preference/session strategy** beyond friendship transactions.

## 11. Data Privacy Considerations

- `User.email` is returned by `GET /api/friend/getAllUsers`, `getAllFriends`, and `getAllRequest` via mapper selection. `getAllUsers` is now limited to addable users but still exposes email.
- Call history stores participant IDs, type, timestamps, duration, and reason. SDP/ICE are never persisted.
- Committed files under `Backend/public/uploads/` may contain real user images and are tracked by git.
- No account deletion/export mechanism.
- Messages are stored in plaintext.
- Notification messages are stored in plaintext.

## 12. Open Database Decisions

1. Keep embedded comment references or rely solely on `Comment.postId`?
2. Store friendship as two documents, one canonical edge document, or a separate `Friendship` collection?
3. Denormalize counts (`likeCount`, `commentCount`, `friendCount`) or aggregate on read?
4. Move messages into a conversation/participant model for inbox/unread support?
5. Adopt migrations and seed scripts before the next schema change?
6. Migrate `meidaIndex` now or after the next release?
