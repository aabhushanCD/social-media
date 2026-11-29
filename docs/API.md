# API Documentation

> REST API served by Express 5 under `/api`, plus Socket.IO realtime events.
> Verified against routers/controllers on 2026-11-28. No OpenAPI/Swagger exists.

## 1. Base URLs and Transport

| Environment | REST base | Socket base | Source |
|---|---|---|---|
| Local | `http://localhost:8000/api` | `http://localhost:8000` | `frontend/src/utils/constants.js` |
| Deployed | Hard-coded Render URL + `/api` | Same host | `frontend/src/utils/constants.js` |

- JSON is default. Multipart is used for endpoints with file uploads.
- Authentication is a **cookie**, not a bearer header.
- There is no API version prefix (`/api/v1` does not exist).
- No CORS wildcard: origins come from `CLIENT_URL_1..9` plus one hard-coded LAN value.

## 2. Authentication

1. `POST /api/auth/login` sets an httpOnly `accessToken` cookie.
2. The JWT payload is `{ userId, purpose: "access", iat, exp }`, valid for 1 day.
3. Protected routes use `verifyToken`:
   - missing cookie → `401 { "message": "No token provided" }`
   - expired → `401 { "message": "Token expired" }`
   - invalid → `401 { "message": "Invalid token" }`
   - non-access purpose → `401 { "message": "Invalid token purpose" }`
4. Logout expires the cookie client-side. There is no server-side revocation.
5. Socket.IO verifies the same `accessToken` cookie during the handshake and derives the user ID server-side. Client-supplied socket user IDs are ignored.

Cookie flags: `httpOnly: true`; `secure`/`sameSite: "none"` when `NODE_ENV=production`, otherwise `sameSite: "lax"`.

## 3. Response Conventions

### Success

No single envelope is enforced. Observed shapes:

```json
{ "success": true, "message": "...", "data": {} }
{ "success": true, "posts": [], "totalPosts": 0, "hasMore": false, "userId": "..." }
{ "message": "...", "newPost": {} }
{ "post": {} }
{ "success": true, "friend": [] }
```

- Some responses omit `success` (create post, single post).
- Some use domain-specific keys (`friend`, `receivedRequest`, `newComment`, `totalLike`).
- Create post returns `200`, not `201`.

### Error

`errorHandler` returns:

```json
{
  "success": false,
  "message": "Human-readable message",
  "code": "VALIDATION_ERROR",
  "errors": {}
}
```

- `errors` appears only when the error carries details.
- 5xx messages are replaced with `"Internal server error"`.
- Mongoose `CastError` → 400 `VALIDATION_ERROR`; duplicate key → 409 `DUPLICATE_KEY`; unknown routes → 404 `ROUTE_NOT_FOUND`.
- **Exception:** `verifyToken` returns `{ "message": "..." }` with no `success`/`code`.

Common codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `DUPLICATE_KEY`, `ROUTE_NOT_FOUND`, `INTERNAL_ERROR`.

## 4. Endpoint Inventory

All paths below are relative to `/api`. "Auth" means the `accessToken` cookie is required unless noted.

### 4.1 Auth (`/api/auth`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| POST | `/auth/register` | No | JSON `{name,email,password}` | 201 `{success,message}` | Password ≥ 8; email normalized; creates unverified user and sends verification email; duplicate email uses the same generic response |
| POST | `/auth/login` | No | JSON `{email,password}` | 200 `{success,message,user}` + cookie | Generic 401 for unknown email/wrong password; unverified users may log in; JWT includes `tokenVersion` |
| POST | `/auth/logout` | Yes | — | 200 `{success,message}` | Clears cookie; token remains valid until expiry unless `tokenVersion` changes |
| GET | `/auth/me` | Yes | — | 200 `{success,user,message}` | Returns normalized preferences and `emailVerifiedAt` |
| PUT | `/auth/changePassword` | Yes | JSON `{currentPassword,newPassword}` | 200 `{success,message}` | Verifies current password, hashes the new one, increments `tokenVersion`, clears the cookie |
| POST | `/auth/sendPassResetMail` | No | JSON `{email}` | 200 `{success,message}` | Always generic; sends a single-use 30-minute reset link when the account exists |
| POST | `/auth/reset-password/:token` | No | JSON `{newPassword}` (`newPass`/`password` also accepted) | 200 `{success,message}` | Single-use hashed token; updates password, increments `tokenVersion`, clears the cookie |
| POST | `/auth/reset/:id/:token` | No | — | 410 `{success:false,message}` | Legacy reset links are rejected; request a new link |
| POST | `/auth/verify-email` | No | JSON `{token}` | 200 `{success,message}` | Single-use 24-hour verification token |
| POST | `/auth/resend-verification` | No | JSON `{email}` | 200 `{success,message}` | Always generic; sends a new verification link when needed |
| POST | `/auth/request-email-change` | Yes | JSON `{newEmail}` | 200 `{success,message}` | Requires a verified current email; sends a 1-hour confirmation link to the new address |
| POST | `/auth/confirm-email-change` | No | JSON `{token}` | 200 `{success,message}` | Verifies the new address, updates the email, increments `tokenVersion`, clears the cookie |
| POST | `/auth/search` | Yes | JSON `{text}` | 200 `{message,success,users}` | Manual route; duplicate of `/search/users` |

Auth attempts are limited per IP in memory: 20 requests/10 minutes for login, register, reset, verify, and email-change confirm; 8 requests/15 minutes for reset/verification/email-change emails. The `user` DTO is `{userId,email,name,imageUrl,phoneNumber,address,preferences,bio,emailVerifiedAt}`.

### 4.2 Profiles (`/api/auth` and `/api/profile`)

The same router is mounted twice.

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/profile/getUserProfile/:Id` | Yes | path user id | 200 `{success,user,posts,highlights,restricted}` | Also `/auth/getUserProfile/:Id`; `user` is `{_id,name,imageUrl,bio,totalFriends}` (no email); `restricted:true` when the profile is friends-only and the requester is not a friend; posts/highlights are filtered by post `visibility` |
| PUT | `/profile/updateProfile` | Yes | multipart `name?`, `bio?`, `phoneNumber?`, `address?`, `profile?` | 200 `{success,message,user}` | Also `/auth/updateProfile`; at least one field required; empty `bio`/`address` clears them |

### 4.3 Highlights (`/api/auth` and `/api/highlight`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| POST | `/highlight/addHighlight` | Yes | JSON `{postId, mediaIndex, memo, type}` | 200 `{success,message}` | Ownership + memo ≤ 24 enforced; `mediaIndex` stored as `meidaIndex` |
| GET | `/highlight/getHighlights` | Yes | — | 200 `{success,highlights}` | Own highlights; returns 404 when none; each item has `id`, `postId`, `caption`, `mediaUrl`, `thumbnail`, `mediaType`, `memo`, `type` |
| DELETE | `/highlight/deleteHighlight/:highlightId` | Yes | path id | 200 `{success,message,highlightId}` | Owner only; removes the highlight subdocument, not the post or media |

### 4.4 Posts and Comments (`/api/post`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| POST | `/post/createPost` | Yes | multipart `content`, `visibility?` (`public`/`friends`/`onlyMe`), `media[]` (max 10) | 200 `{message,newPost}` | Defaults to `public`; unpopulated creator |
| GET | `/post/getPostPagenation` | Yes | query `page`, `limit` | 200 `{success,message,posts,totalPosts,hasMore,userId}` | Default limit 3, max 50; only visible posts; count/hasMore use the same visibility filter |
| GET | `/post/getSearchedPost` | Yes | body `searchPost` (GET body) | 200 `{success,posts,count}` | Anti-pattern; duplicate of `/search/posts`; visibility-filtered |
| DELETE | `/post/deletePost/:postId` | Yes | path id | 200 `{success,message}` | Owner only |
| PUT | `/post/updatePost` | Yes | JSON `{postId,newContent?,visibility?}` | 200 `{success,message,post}` | Owner only; at least one field |
| PUT | `/post/updatePost/:postId` | Yes | JSON `{newContent?,visibility?}` | 200 `{success,message,post}` | Same handler; returns populated post |
| GET | `/post/getSinglePost/:postId` | Yes | path id | 200 `{post}` | 404 when hidden or missing |
| GET | `/post/myPost` | Yes | — | 200 `{success,posts}` | All own posts, including onlyMe; unpopulated |
| PUT | `/post/like_dislikePost/:postId` | Yes | path id | 200 `{success,message,likes}` | Toggles; 404 when post is hidden; emits notification |
| GET | `/post/getPostLikes/:postId` | Yes | query `limit?` | 200 `{success,total,returned,hasMore,users}` | 404 when hidden; likers with `{_id,name,imageUrl}`; limit 50, max 100 |
| POST | `/post/sendComment/:postId` | Yes | multipart `commentText`, `file?` | 200 `{message,success,newComment}` | 404 when hidden; text or image required |
| GET | `/post/getAllComments/:postId` | Yes | path id | 200 `{success,message,comments}` | 404 when hidden; newest first; no pagination |
| DELETE | `/post/deleteComment/:postId/comment/:commentId` | Yes | path ids | 200 `{success,message}` | 404 when hidden; comment author or post owner |
| PUT | `/post/editComment/:commentId` | Yes | JSON `{commentText}` | 200 `{success,message,comment}` | 404 when parent post hidden; comment author only |
| PUT | `/post/likeComment/:commentId` | Yes | path id | 200 `{success,message,totalLike}` | 404 when parent post hidden; `totalLike` is an array of user ids |

### 4.5 Friends (`/api/friend`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/friend/getAllFriends` | Yes | — | 200 `{success,friend:[]}` | Populated `{_id,name,email,imageUrl}` |
| GET | `/friend/getAllRequest` | Yes | — | 200 `{success,receivedRequest:[]}` | Incoming requests |
| POST | `/friend/sendRequest/:toId` | Yes | path user id | 200 `{success,message}` | Transaction; 403 when the target disabled friend requests |
| POST | `/friend/acceptRequest/:friendId` | Yes | path user id | 200 `{success,message}` | Transaction |
| GET | `/friend/getAllUsers` | Yes | — | 200 `{success,users:[]}` | Users eligible to add: excludes self, existing friends, pending sent/received requests, and blocked users. Returns `_id`, `name`, `email`, `imageUrl` (path retained for frontend compatibility) |

No endpoints for decline, remove, block, or relationship status.

### 4.6 Messages (`/api/message`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/message/conversations` | Yes | — | 200 `{success,conversations}` | Latest visible message per peer; used by the sidebar previews |
| GET | `/message/:receiverId` | Yes | path user id | 200 `{success,messages}` | Full history, ascending; excludes messages deleted for the requester or everyone |
| POST | `/message/sent/to/:receiverId` | Yes | multipart `text?`, `media?` | 200 `{success,message,newMessage}` | Receiver existence checked; 403 when the receiver is friends-only and the sender is not a friend |
| DELETE | `/message/:messageId` | Yes | query `scope=me|everyone` | 200 `{success,message,messageId,scope}` | Participants only; `everyone` requires the sender |
| GET | `/message/all/user` | Yes | — | 200 `{success,users}` | All other users; frontend does not use it |

### 4.7 Notifications (`/api/notification`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/notification` | Yes | — | 200 `{success,notifications}` | Newest first; no pagination; like/comment preferences are enforced at creation |
| PATCH | `/notification/read-all` | Yes | — | 200 `{success,modifiedCount}` | Marks all unread notifications read, including legacy documents with a missing/null `isRead` |
| PATCH | `/notification/read/:id` | Yes | path id | 200 `{success,notification}` | Receiver-scoped |
| DELETE | `/notification/:id` | Yes | path id | 200 `{success,message}` | Receiver-scoped |
| DELETE | `/notification/` | Yes | — | 200 `{success,message}` | Clears all for receiver |

UI currently calls only `GET`.

### 4.8 Search (`/api/search`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| POST | `/search/users` | Yes | JSON `{text}` | 200 `{message,success,users}` | Regex over name; no pagination |
| POST | `/search/posts` | Yes | JSON `{searchPost}` | 200 `{success,posts,count}` | `$text`; no UI |

### 4.9 Calls (`/api/call`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/call/ice` | Yes | — | 200 `{success,iceServers}` | STUN/TURN configuration from env |
| GET | `/call/history` | Yes | — | 200 `{success,calls}` | Latest 25 calls for the current user |
| GET | `/call/history/:peerId` | Yes | path user id | 200 `{success,calls}` | Terminal calls between the current user and the peer, ascending; used by the chat timeline |

Call lifecycle and media signaling use Socket.IO, documented in §7.

### 4.10 Settings (`/api/settings`)

| Method | Path | Auth | Input | Success response | Notes |
|---|---|---|---|---|---|
| GET | `/settings` | Yes | — | 200 `{success,preferences}` | Returns normalized privacy/notification preferences |
| PATCH | `/settings/privacy` | Yes | JSON `profileVisibility?`, `allowFriendRequests?`, `messagePrivacy?` | 200 `{success,message,user}` | Enums: `public|friends`, `everyone|friends`; unknown fields ignored; at least one field required |
| PATCH | `/settings/notifications` | Yes | JSON `likes?`, `comments?` | 200 `{success,message,user}` | Booleans only; at least one field required |

Preferences are also included in `/auth/me` and login/register responses via the normalized auth-user mapper. Defaults preserve previous behavior: public profile, friend requests allowed, messages from everyone, likes/comments notifications on.

## 5. Request Examples

### Login

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "user@example.com", "password": "correct-horse" }
```

```http
HTTP/1.1 200 OK
Set-Cookie: accessToken=<jwt>; HttpOnly; Path=/; SameSite=Lax

{ "success": true, "message": "Successfully login!", "user": { "userId": "...", "email": "...", "name": "..." } }
```

### Feed

```http
GET /api/post/getPostPagenation?page=1&limit=3
Cookie: accessToken=<jwt>
```

```json
{
  "success": true,
  "message": "Successfully fetched posts",
  "posts": [],
  "totalPosts": 0,
  "hasMore": false,
  "userId": "..."
}
```

### Create post

```http
POST /api/post/createPost
Content-Type: multipart/form-data
Cookie: accessToken=<jwt>

content=Hello
visibility=friends
media=<binary>
```

```json
{ "message": "Successfully Posted!", "newPost": { "_id": "...", "creatorId": "...", "content": "Hello", "visibility": "friends", "media": [], "likes": [], "comments": [] } }
```

### Update post

```http
PUT /api/post/updatePost/<postId>
Content-Type: application/json
Cookie: accessToken=<jwt>

{ "newContent": "Updated text", "visibility": "onlyMe" }
```

```json
{ "success": true, "message": "successfully update post", "post": { "_id": "...", "creatorId": { "_id": "...", "name": "...", "imageUrl": "..." }, "content": "Updated text", "visibility": "onlyMe", "media": [], "likes": [], "comments": [] } }
```

### Error

```json
{ "success": false, "message": "Invalid post id", "code": "VALIDATION_ERROR" }
```

## 6. Validation Summary

| Area | Validation |
|---|---|
| ObjectIds | `mongoose.isValidObjectId` via `assertObjectId` |
| Auth | required fields, email format, password ≥ 8, normalized email, verification/reset/email-change token type and expiry; generic public email responses |
| Profile | name ≤ 80, bio ≤ 50, address ≤ 200, phone 7–15 digits; email is read-only outside the verified email-change flow |
| Settings | privacy enums, boolean toggles, at least one changed field |
| Post | non-empty content or media; `visibility` is `public`, `friends`, or `onlyMe`; update requires at least one changed field |
| Comment | non-empty text or file |
| Message | non-empty text or file; receiver exists; delete scope `me|everyone`; `everyone` sender-only; participant check |
| Friend | target exists, not self, no duplicate/pending/friendship conflict |
| Highlight | ownership, type ∈ image/video, memo ≤ 24 |
| Notification | ownership via `receiverId` |
| Pagination | page > 0, limit 1..50, defaults 1/3 |

Not validated: request schemas as a whole, email format, string max lengths, upload MIME/size, unknown body fields, query types, regex escaping.

## 7. Socket.IO Events

### Connection

```js
io(socketBaseUrl, { withCredentials: true })
```

The server reads the httpOnly `accessToken` cookie from the handshake, verifies the JWT, and joins the socket to the verified user room. A client-supplied `userId` is ignored. Invalid/missing tokens fail the handshake.

### Client → Server — Calls

| Event | Payload | Server behavior |
|---|---|---|
| `call:start` | `{receiverId, type}` | Validates friend/busy, creates `callId`, persists ringing call, notifies both users |
| `call:accept` | `{callId}` | Receiver-only; marks connecting, notifies caller |
| `call:reject` | `{callId}` | Receiver-only; marks rejected, notifies caller |
| `call:end` | `{callId, reason?}` | Either participant; marks ended, notifies both |
| `call:connected` | `{callId}` | Either participant; marks connected/persists `answeredAt` |
| `webrtc:offer` | `{callId, sdp}` | Caller-only; relays to receiver |
| `webrtc:answer` | `{callId, sdp}` | Receiver-only; relays to caller |
| `webrtc:ice` | `{callId, candidate}` | Either participant; relays to the other |

### Server → Client — Calls

| Event | Payload | Trigger |
|---|---|---|
| `call:ringing` | `{callId,type,receiver,startedAt}` | Call created for caller |
| `call:incoming` | `{callId,type,caller,startedAt}` | New call for receiver |
| `call:accepted` | `{callId}` | Receiver accepted |
| `call:connected` | `{callId}` | Media connection reported connected |
| `call:rejected` | `{callId}` | Receiver declined |
| `call:ended` | `{callId,reason,endedBy}` | Either user ended or disconnected |
| `call:missed` | `{callId,reason}` | Ringing timeout |
| `call:failed` | `{callId,reason}` | Connection/setup timeout |
| `call:history` | `{callId,callerId,receiverId,type,status,startedAt,endedAt,durationSeconds}` | Terminal call persisted; both participants |
| `call:error` | `{callId?,code,message}` | Validation/auth/busy/rate-limit error |
| `webrtc:offer` | `{callId,from,sdp}` | Remote offer |
| `webrtc:answer` | `{callId,from,sdp}` | Remote answer |
| `webrtc:ice` | `{callId,from,candidate}` | Remote ICE candidate |
| `newMessage` | full message object | Message created (sender and receiver) |
| `newMessageNotify` | message text | Message created (receiver only) |
| `message:deleted` | `{messageId,scope,deletedBy,senderId,receiverId}` | Message deleted for one user or everyone |
| `notification` | populated notification | Notification created |

### Known realtime constraints

- No delivery acknowledgements or offline queue for chat/messages.
- No Redis adapter; multiple server instances would not share rooms or the in-memory call registry.
- No presence/typing/read events.
- Call signaling is rate-limited per socket; call history is persisted.
- Socket disconnect ends an active call (no full resync/reconnect flow).

## 8. API Design Inconsistencies

1. Duplicate routes: `/auth/search` vs `/search/users`; `/post/getSearchedPost` vs `/search/posts`; profile/highlight mounted twice.
2. Inconsistent response envelopes and status codes.
3. Verb-based camelCase paths and misspellings (`getPostPagenation`, `like_dislikePost`).
4. GET request that reads a body (`getSearchedPost`).
5. Mixed auth: single post is public; most other reads require auth.
6. No pagination on lists except feed.
7. No API versioning or OpenAPI schema.
8. Frontend hard-codes paths and relies on trailing-slash tolerance.
9. Error shape differs for middleware vs handler errors.
10. Search endpoints use POST for read operations.

## 9. Changing the API Safely

1. Search both frontend and backend for the path (including misspellings).
2. Preserve the existing path or add an alias; do not silently rename.
3. Update the controller response and every consumer.
4. Update this document.
5. Add a test covering success, validation failure, and authorization failure.
6. Keep cookies/CORS behavior unchanged unless the security task explicitly covers it.
