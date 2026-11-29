# Feature Documentation

> As-built inventory verified against source on 2026-11-28.
> The root `README.md` is **not** authoritative. See §13 for the claim-vs-reality comparison.

## Status Legend

| Code | Meaning |
|---|---|
| **1** | Fully implemented (works end-to-end, basic quality) |
| **2** | Partially implemented (works with material gaps) |
| **3** | UI implemented, backend incomplete/absent |
| **4** | Backend/API implemented, UI incomplete/absent |
| **5** | Broken or inconsistent |
| **6** | Planned/claimed but not implemented |
| **7** | Redundant or unnecessary |

"Fully implemented" means the happy path works; it does not mean production-hardened. Security, validation, pagination, and test gaps are documented separately.

---

## 1. Authentication & Account Management

### 1.1 Register — Status 1

- **Description:** Create an account with name, email, password.
- **Implementation:** `Backend/src/modules/auth/auth.service.ts` validates required fields and password length, checks duplicate email, bcrypt-hashes (cost 10), creates User. `auth.controller.ts` returns 201. UI: `frontend/src/features/auth/components/SignupForm.jsx` + `pages/SignupPage.jsx`, through `authContext.register`.
- **API:** `POST /api/auth/register` (public).
- **Database:** `User` (`name`, `email`, `password`).
- **Limitations:** No email verification, no email format validation server-side, no name length limit, no case-insensitive email normalization, duplicate-email response enables account enumeration.
- **Missing:** Verification, password-strength policy, Terms acceptance, rate limiting.
- **Improvements:** Normalize email, add Zod validation, generic duplicate response, send verification email.

### 1.2 Login — Status 1

- **Description:** Email/password login with httpOnly JWT cookie.
- **Implementation:** `auth.service.ts` compares bcrypt hash, signs `{userId, purpose:"access"}` for 1 day, sets `accessToken` cookie via `auth.controller.ts`. UI: `LoginForm.jsx`.
- **API:** `POST /api/auth/login` (public).
- **Database:** `User`.
- **Limitations:** Invalid email/password both return 400 with distinct messages; no rate limiting or lockout; no refresh token; no "remember me".
- **Missing:** Throttling, generic credential errors, account lockout, 2FA.
- **Improvements:** Return 401 with a generic message, add rate limiting, add refresh-token rotation.

### 1.3 Session Check and Route Protection — Status 1

- **Description:** On app load, fetch the current user and gate protected routes.
- **Implementation:** `authContext.jsx` calls `meApi()` once; `ProtectedRoute.jsx` shows a loader then redirects unauthenticated users to `/login`; `PublicRoutes.jsx` redirects authenticated users to `/home`.
- **API:** `GET /api/auth/me` (auth).
- **Database:** `User`.
- **Limitations:** No 401 interceptor; expired sessions fail only on the next request; no refresh; no role-based guards.
- **Missing:** Token refresh, role/permission guards, session-expiry UX.
- **Improvements:** Add axios response interceptor, centralize auth failure handling.

### 1.4 Logout — Status 2

- **Description:** Clear the auth cookie.
- **Implementation:** `auth.controller.ts` validates the user still exists via `authService.logout`, then sets an expired cookie. UI: Navbar/MenuBar call `logout()`.
- **API:** `POST /api/auth/logout` (auth).
- **Database:** `User` existence check.
- **Limitations:** No server-side revocation; a stolen JWT remains valid until expiry. Clearing the cookie is the only effect.
- **Missing:** Token revocation/versioning.
- **Improvements:** Add `tokenVersion` to User and include it in JWT; increment on logout/password change.

### 1.5 Password Reset — Status 2

- **Description:** Request a reset link by email and set a new password.
- **Implementation:** `auth.service.ts` signs a 15-minute `password-reset` JWT and calls `auth.mailer.ts`, which creates an **Ethereal test SMTP account per request** and prints a preview URL to the server log. Reset verifies token purpose/user match, then hashes the new password. UI: `ForgetPasswordForm.jsx`, `ResetPasswordForm.jsx`, `auth.service.js`.
- **API:** `POST /api/auth/sendPassResetMail`, `POST /api/auth/reset/:id/:token` (public).
- **Database:** `User.password`.
- **Limitations:** Real users never receive the email in production; reset tokens are reusable until expiry; endpoint reveals whether an email exists; no rate limiting; token is passed in the URL.
- **Missing:** Production SMTP, single-use tokens, invalidate on password change, generic responses, audit trail.
- **Improvements:** Configurable SMTP, store token hash/`jti` with expiry, consume on use, rate limit, generic "if the account exists…" response.

### 1.6 Refresh Tokens — Status 6

- **Claim:** README says "JWT based authentication with refresh tokens."
- **Reality:** Only a 1-day access cookie exists. No refresh endpoint, token, or rotation.
- **Improvement:** Implement short-lived access + rotating refresh token, or remove the claim.

### 1.7 Email Verification — Status 6

- No verification token, field, endpoint, or email.
- **Improvement:** Add `emailVerified`, verification tokens, resend flow, and gate sensitive actions.

### 1.8 Roles / Admin Access — Status 6

- README claims role-based access, but there is no role field or authorization middleware. All authenticated users are equivalent.
- **Improvement:** Add a role field and a `requireRole()` middleware only when an admin surface is actually built.

### 1.9 Rate Limiting / Input Sanitization — Status 6

- README claims rate limiting and XSS sanitization. Neither exists. React escapes rendered text, which limits reflected XSS, but there is no server-side sanitization, regex escaping, helmet, or rate limiter.

---

## 2. Profiles and Settings

### 2.1 Own Profile — Status 2

- **Description:** Show avatar, name, bio, post count, highlights, and a posts grid.
- **Implementation:** `MyProfile.jsx` fetches `myPosts()`; `ProfileHeader.jsx` reads `currentUser`; `ProfileHighlights.jsx` fetches/creates highlights; `ProfilePostsGrid.jsx` renders media.
- **API:** `GET /api/post/myPost`, `GET/POST /api/highlight/*`.
- **Database:** `User`, `Post`.
- **Limitations:** `currentUser.friendsCount` is never populated, so friend count is always 0; posts are unpopulated (no author needed here); edit creates a stale profile until refresh.
- **Missing:** Accurate friend count, archived posts, saved posts, tagged posts.
- **Improvements:** Return friend count from `/me` or a profile summary endpoint; make tabs real.

### 2.2 Other User Profile — Status 1

- **Description:** View another user's profile, posts, friend count, and highlights.
- **Implementation:** `OtherProfile.jsx` calls `getUserProfile(Id)`; backend `profile.service.ts` loads user, posts by creator, friend count, maps highlights.
- **API:** `GET /api/profile/getUserProfile/:Id` (auth). Also mounted at `/api/auth/getUserProfile/:Id`.
- **Database:** `User`, `Post`, `Friend`.
- **Limitations:** No friend-request/message actions; `website` is read by UI but not stored on User; friend count loads the full friend array to count; friends-only profiles return a restricted payload (`restricted: true`, no posts/highlights) instead of a 403.
- **Missing:** Friend action buttons, mutual friends, block/report.
- **Improvements:** Add `website` or remove the UI branch; add relationship state to the response.

### 2.3 Edit Profile — Status 2

- **Description:** Update name, bio, avatar, phone number, and address.
- **Implementation:** `EditProfile.jsx` builds multipart form; `profile.service.ts` validates fields, uploads avatar, updates name/bio/phone/address, returns mapped auth user; context is updated.
- **API:** `PUT /api/auth/updateProfile` (also `/api/profile/updateProfile`) (auth, multipart field `profile`).
- **Database:** `User`.
- **Limitations:** Name cannot be cleared; old avatar remains in Cloudinary; no email editing (needs verification); error handling in the old edit modal uses `error.message` instead of the server message.
- **Missing:** Avatar removal, cache invalidation.
- **Improvements:** Delete replaced avatar, return a fully normalized user DTO, migrate email change to a verified flow.

### 2.4 Highlights — Status 2

- **Description:** Pin a media item from one of your posts as a profile highlight with a short memo.
- **Implementation:** `ProfileHighlights.jsx` two-step modal (memo → media selection); `highlight.service.ts` validates ownership/type/memo length, pushes into `User.highlight`; `mapHighlights` resolves the selected media.
- **API:** `POST /api/highlight/addHighlight`, `GET /api/highlight/getHighlights` (auth; also under `/api/auth`).
- **Database:** `User.highlight[]` (`post`, `meidaIndex`, `type`, `memo`).
- **Limitations:** No edit/delete/reorder; memo length 24; frontend always sends `type: "image"` even for videos; empty highlights returns 404 (frontend shows an error toast); no validation that `mediaIndex` exists; field name typo `meidaIndex` is persisted.
- **Missing:** Delete/edit, video type detection, empty-state 200 response.
- **Improvements:** Add delete/edit endpoints, derive type from media, migrate typo, return `[]` instead of 404.

### 2.5 Settings Pages — Status 1

- **Description:** Responsive settings shell with Account, Privacy, Security, and Notification sections.
- **Implementation:** `SettingLayout.jsx` + `ASidebar.jsx` (sticky header, desktop sidebar, mobile tabs); `Account.jsx` edits name/bio/phone/address/avatar; `Security.jsx` changes the password; `Privacy.jsx` edits profile visibility, friend requests, and message privacy; `Notification.jsx` toggles like/comment notifications. Shared pieces live in `SettingsUI.jsx`; API calls in `settings.service.js`.
- **API:** `PUT /api/profile/updateProfile`, `PUT /api/auth/changePassword`, `GET /api/settings`, `PATCH /api/settings/privacy`, `PATCH /api/settings/notifications`.
- **Database:** `User`, `User.preferences`.
- **Limitations:** Password change signs out only the current browser; other JWTs remain valid until expiry (P0-04). No email change, 2FA, session/device list, account deletion, or data export. Preferences cover only enforceable in-app behavior.
- **Missing:** Session revocation, email verification flow, account deletion/export.
- **Improvements:** Add token versioning and a session store; expand notification types when friend/message/call notifications are persisted.

### 2.6 Cover Photo, Phone, Address — Status 6 / 1

- **Reality:** `User` stores `phoneNumber` and `address`; both are now editable from Settings → Account. There is no cover-photo field.
- **Improvement:** Add a cover photo only if the product needs it.

---

## 3. Posts, Feed, and Comments

### 3.1 Create Post — Status 1

- **Description:** Publish text and up to 10 media files.
- **Implementation:** `CreatePostCart.jsx` sends multipart; `post.service.ts` validates non-empty, uploads via `Promise.all` to Cloudinary, maps media, creates Post.
- **API:** `POST /api/post/createPost` (auth, multipart `content`, `media[]`).
- **Database:** `Post`.
- **Limitations:** No content max length; no upload validation; `mapUploadedMedia` trusts Cloudinary `resource_type` (`raw`/`image`/`video`) but the model enum is `image|video|audio`, so non-image/video files fail after upload; audio is never uploaded as audio; returned post is unpopulated, breaking author rendering in the feed until refresh.
- **Missing:** Drafts, scheduling, privacy, hashtags, mentions, edit-before-publish.
- **Improvements:** Add validation, normalize media types, populate creator in the response.

### 3.2 Feed and Infinite Scroll — Status 1

- **Description:** Reverse-chronological global feed with infinite scroll.
- **Implementation:** `Home.jsx` uses `IntersectionObserver`, requests page N with limit 3, appends posts; `PostContainer.jsx` renders cards; backend clamps page/limit and computes `hasMore`.
- **API:** `GET /api/post/getPostPagenation?page=&limit=` (auth).
- **Database:** `Post` + populated `creatorId`.
- **Limitations:** Not friends/privacy filtered; `countDocuments` + `skip/limit` per page; new posts are prepended unpopulated; no deduplication if pages shift; limit hard-coded to 3 in the frontend.
- **Missing:** Cursor pagination, ranking, refresh, pull-to-refresh, per-post realtime updates.
- **Improvements:** Add indexes and cursor pagination; return populated creator on create.

### 3.3 Like/Unlike Post — Status 1

- **Description:** Toggle a like with optimistic UI.
- **Implementation:** `PostAction.jsx` optimistically updates local likes, calls API, rolls back on failure; backend `$addToSet`/`$pull`, emits `post.liked` for notifications.
- **API:** `PUT /api/post/like_dislikePost/:postId` (auth).
- **Database:** `Post.likes[]`.
- **Limitations:** No like-list UI; likes array is unbounded; no rate limiting; concurrent toggles can race.
- **Missing:** Likers modal, reaction types.
- **Improvements:** Return a canonical `liked` boolean + count, add indexes/limits for likers.

### 3.4 Comments (Create/List) — Status 1

- **Description:** Add text and/or an image comment; list comments for a post.
- **Implementation:** `CommentInput.jsx` posts multipart; `comment.service.ts` validates non-empty, checks post, uploads image, creates Comment, pushes id to `Post.comments`, returns populated comment; `Post.jsx` lazy-loads comments in a modal.
- **API:** `POST /api/post/sendComment/:postId`, `GET /api/post/getAllComments/:postId` (auth).
- **Database:** `Comment`, `Post.comments[]`.
- **Limitations:** No pagination; newest-first list; no replies; comment images never deleted; duplicated references; modal overlay is not fixed/full-screen.
- **Missing:** Replies, mentions, pagination, edit history, moderation.
- **Improvements:** Paginate, add replies, delete media with comment, fix modal shell.

### 3.5 Comment Edit/Delete/Like — Status 1

- **Description:** Edit own comment text, delete own comment (or as post owner), like a comment.
- **Implementation:** `CommentListData.jsx` + `comment.service.ts`; backend enforces author/post-owner rules, updates text, removes references, toggles likes.
- **API:** `PUT /api/post/editComment/:commentId`, `DELETE /api/post/deleteComment/:postId/comment/:commentId`, `PUT /api/post/likeComment/:commentId` (auth).
- **Database:** `Comment`.
- **Limitations:** Comment images are still not deleted with the comment; no notification cleanup on deletion; no reply editing.
- **Missing:** Reply editing, admin moderation.
- **Improvements:** Delete comment media and related notifications; add replies.

### 3.6 Comment Counts — Status 1

- **Description:** Display like and comment counts.
- **Implementation:** `Post.jsx` owns a local `commentCount` seeded from the post and updated when comments load/create/delete; `PostLikeCommentCount.jsx` renders it.
- **Limitations:** The count is local to the mounted post; other open views are not synchronized.
- **Improvement:** Add a canonical count to the API and update it from realtime comment events.

### 3.7 Delete Post — Status 1

- **Description:** Owner deletes a post.
- **Implementation:** `PostContainer` calls `deletePost`; backend checks existence + ownership, deletes media, deletes comments by ids, deletes the post, emits `post.deleted` so notifications are removed.
- **API:** `DELETE /api/post/deletePost/:postId` (auth).
- **Database:** `Post`, `Comment`, `Notification`, Cloudinary.
- **Limitations:** No transaction across Mongo/Cloudinary; comment images not deleted; media failures swallowed; no soft delete/undo.
- **Missing:** Undo, audit trail, cascade for highlights pointing at the post.
- **Improvements:** Add cleanup for comment media and highlights; consider soft delete.

### 3.8 Edit Post — Status 4

- **Description (intended):** Edit post text.
- **Implementation:** Backend `PUT /api/post/updatePost` and `PUT /api/post/updatePost/:postId` update `content` for the owner. The post menu now hides the edit action because no edit UI is implemented, so there is no runtime error.
- **Missing:** Frontend edit modal/service and feed update.
- **Improvement:** Add the owner-only edit flow and wire it to the existing endpoints. See roadmap P0-06.

### 3.9 Single Post View — Status 1

- **Description:** Fetch and display one post with likes, comments, and inline comment creation.
- **Implementation:** `PostDetailPage.jsx` fetches `/post/getSinglePost/:postId`; `Post.jsx` renders inline comments when `inlineComments` is set; `PostHead` timestamp and profile media grids link to the detail page.
- **API:** `GET /api/post/getSinglePost/:postId` (**auth**).
- **UI:** `/post/:postId` route inside the protected layout.
- **Limitations:** No privacy enforcement beyond auth; comment pagination is absent.
- **Improvement:** Add visibility rules and comment pagination.

### 3.10 Post Search — Status 4

- **Description (backend):** Mongo `$text` search over post content, sorted by text score.
- **API:** `GET /api/post/getSearchedPost` (auth; reads `req.body.searchPost` on a GET) and `POST /api/search/posts` (auth).
- **UI:** None.
- **Limitations:** No UI, no pagination, GET-with-body anti-pattern, no hashtag support.
- **Improvement:** Add a search results page, use POST or query params consistently, paginate.

### 3.11 Post Privacy — Status 6

- README claims Public/Friends/Only Me. There is no field, filter, or UI. Every authenticated user sees every post in the global feed.
- **Improvement:** Add `visibility` to Post, friendship-aware query, UI control, and enforcement on single-post/comment access.

### 3.12 Hashtags — Status 6

- README claims hashtags for searchability. The only related code is a text index on `Post.content`. No parsing, `hashtags` field, hashtag pages, or trending data.
- **Improvement:** Parse on write, store normalized tags, index them, add tag pages/search.

### 3.13 Saved/Bookmarked Posts — Status 6 / 3

- README claims save/bookmark. `ProfileTabs.jsx` renders a `Bookmark` icon with no behavior. No model or endpoint.
- **Improvement:** Add `SavedPost` collection or `User.savedPosts[]`, endpoints, and a profile tab.

### 3.14 Trending Posts/Topics — Status 6

- README claims trending based on likes/comments. There is no API or aggregation. The former hard-coded topic panel in `RightSideBar.jsx` was removed during the home sidebar redesign.
- **Improvement:** Aggregate by likes/comments in a time window; cache results.

### 3.15 Share — Status 1

- **Implementation:** `PostAction.jsx` uses `navigator.share` or clipboard with `/post/:postId`; the detail route now exists.
- **Limitations:** No in-app repost/reaction; shared URL requires the viewer to be logged in.
- **Improvement:** Add an in-app share/repost flow.

### 3.16 Nested Comment Replies — Status 6 / 4

- `Comment.replies[]` exists in the schema (`user`, `content`, `createdAt`), but there are no endpoints, service methods, or UI.
- **Improvement:** Add reply create/list/delete + notifications, or remove the unused schema.

### 3.17 Post Media Rendering — Status 1 (basic)

- `PostContent.jsx` supports image/video/audio and grids 1/2/2+ items; `ProfilePostsGrid.jsx` renders the first media item with a `+N` badge.
- **Limitations:** Audio upload path does not produce `type: "audio"`; video thumbnails are derived by appending `.jpg` to the secure URL, which is not a guaranteed transformation; no lightbox.

---

## 4. Friends and Social Graph

### 4.1 Send Friend Request — Status 1

- **Implementation:** `AddFriendCart.jsx` → `sendRequest`; `friend.service.ts` validates target, self, relationship state; transaction adds to actor `sentRequest` and target `receivedRequest` with upserts.
- **API:** `POST /api/friend/sendRequest/:toId` (auth).
- **Database:** `Friend`.
- **Limitations:** Requires MongoDB transactions (replica set); no notification; the card shows a local "Request sent" state, but other tabs/lists are not synchronized; no rate limit; target existence check excludes password but returns minimal user; returns 403 when the target disabled friend requests.
- **Improvement:** Emit a friend-request event/notification, update the card state, make the request idempotent.

### 4.2 Accept Friend Request — Status 1

- **Implementation:** `FriendRequestCart.jsx` → `acceptRequest`; policy requires a pending received request; transaction adds mutual friends and pulls request arrays.
- **API:** `POST /api/friend/acceptRequest/:friendId` (auth).
- **Database:** `Friend`.
- **Limitations:** No notification; the card shows a local "Friends" state, but the list/tab counts are not refreshed; no decline; no reciprocal validation of the target's sent array (received array is authoritative).
- **Improvement:** Emit an event, refresh lists, add decline.

### 4.3 Friends/Requests/All-Users Lists — Status 1

- **Implementation:** `FriendContainer.jsx` + `FriendTabs.jsx`; backend populates arrays and maps to `{_id,name,email,imageUrl}`.
- **API:** `GET /api/friend/getAllFriends`, `/getAllRequest`, `/getAllUsers` (auth).
- **Database:** `Friend`, `User`.
- **Limitations:** `getAllUsers` now returns only addable users (server excludes self, friends, pending requests, and blocked users), but still includes email with no pagination/search; arrays can contain deleted users (mapper filters nulls); no relationship status in the list; the addable-users request runs on page load and sets the "Add Friends" tab.
- **Improvement:** Paginate, exclude sensitive fields, include relationship state, add search.

### 4.4 Remove Friend — Status 6

- README claims it; no endpoint, policy, or UI exists.
- **Improvement:** Add symmetric removal, event, UI confirmation, optional block.

### 4.5 Decline Friend Request — Status 6

- Not implemented. The former dead Decline button was removed from the request card; no decline endpoint exists.
- **Improvement:** Add `DELETE /declineRequest/:id` and wire it with a proper confirmation state.

### 4.6 Block User — Status 4

- `Friend.blockedFriend[]` exists but is unused. No endpoint, filtering, or UI.
- **Improvement:** Implement block/unblock and enforce in messaging, friend requests, and feeds; or remove the field.

### 4.7 Friend Suggestions — Status 2

- **Implementation:** The Home-only `RightSideBar.jsx` loads friends, incoming requests, and all other users, excludes existing friends/requesters, and displays up to three real users with a working "Add" action. It shows real counts and pending requests with a working "Accept" action.
- **API:** `GET /api/friend/getAllFriends`, `/getAllRequest`, `/getAllUsers`; `POST /api/friend/sendRequest/:toId`, `/acceptRequest/:friendId`.
- **Limitations:** Suggestions come from the addable-users endpoint (friends and pending requests are excluded server-side), but they are not mutual-friend ranked. A race can still produce a 409, which is handled by removing the row/reloading. `getAllUsers` still exposes email at the API level (not rendered).
- **Improvement:** Add a dedicated suggestions endpoint with relationship state and mutual-friend ranking; paginate user lists.

### 4.8 Presence/Online Indicator — Status 5

- `AllFriendCart.jsx` renders a static green dot. No presence tracking exists.
- **Improvement:** Track socket connect/disconnect and expose presence via API/socket.

---

## 5. Messaging and Calls

### 5.1 One-to-One Messaging — Status 1

- **Description:** Send text and/or media to another user; load conversation history.
- **Implementation:** `Messanger.jsx` lists friends; `ChatBox.jsx` loads history and appends socket messages; `ChatInputs.jsx` sends multipart; backend validates receiver and content, uploads media, persists, emits realtime.
- **API:** `GET /api/message/:receiverId`, `POST /api/message/sent/to/:receiverId` (auth, multipart `text`, `media`).
- **Database:** `Messenger`.
- **Limitations:** Messaging is open unless the receiver sets `messagePrivacy` to friends-only, in which case non-friends get 403; no pagination (full history); no unread/read state; no message edit/delete; no typing; sender relies on socket echo; no retry/offline queue; `media` stores only a URL (not publicId/type), so deletion/cleanup is impossible.
- **Missing:** Conversation model, read receipts, unread counts, pagination, message deletion, attachments beyond a single file.
- **Improvements:** Add conversation/participant model, cursor pagination, recipient policy, local append + socket dedupe.

### 5.2 Realtime Delivery — Status 2

- **Implementation:** `realtime.service.ts` emits `newMessage` to both rooms and `newMessageNotify` to the receiver; `ChatBox` listens for `newMessage`.
- **Limitations:** Socket identity is unauthenticated; messages are not delivered if the recipient is offline (only persisted); no delivery/read acknowledgment.
- **Improvement:** Authenticate sockets, add ack IDs, persist delivery status.

### 5.3 Conversation List — Status 2

- **Implementation:** `MessangerBox.jsx` lists friends fetched from `/friend/getAllFriends`, with inert search and tabs ("All/Unread/Groups/Communities").
- **Limitations:** No last message, timestamp, unread badge, pinning, or sorting by activity; no groups.
- **Improvement:** Add a conversations endpoint with last message/unread counts.

### 5.4 Typing Indicator — Status 6

- README claims it. No socket events or UI.
- **Improvement:** Add `typing:start/stop` events scoped to authenticated participants.

### 5.5 Read Receipts — Status 6

- README claims it. No read state on messages, no events, no UI.
- **Improvement:** Add `readAt`/`readBy`, mark-read endpoint, socket event.

### 5.6 Online/Offline Status — Status 6

- README claims it. No presence system (the green dot is fake).
- **Improvement:** Track socket connections, store last-seen, expose presence.

### 5.7 Message Notifications — Status 2

- **Implementation:** `newMessageNotify` carries only text; `Notification.jsx` tries to update a "new message" popup.
- **Limitations:** Not persisted; `setNewMessageNotification` is not provided by `NavNotification`, so the handler throws; no notification when the chat is closed; no unread count.
- **Improvement:** Persist message notifications or add a conversation unread model; fix the handler.

### 5.8 Audio/Video Calls — Status 2

- **Implementation:** `CallProvider.jsx` owns call state/media/peer/socket handling; `CallOverlay.jsx` renders incoming/outgoing/active UI; `ChatBox.jsx` starts audio/video calls. Backend `src/modules/calls/*` provides an authenticated, server-authoritative registry, lifecycle service, persistence, and signaling handlers.
- **API/socket:** `GET /api/call/ice`, `GET /api/call/history`; socket events `call:start`, `call:accept`, `call:reject`, `call:end`, `call:connected`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice` and corresponding server events.
- **Database:** `calls` collection with caller/receiver/type/status/timestamps/duration/reason.
- **Limitations:** TURN must be configured for restrictive networks; call history has no UI; no audio input/output device selection; no group calls/screen share; in-memory registry is single-instance; only backend unit tests exist; socket disconnect ends the call rather than resyncing.
- **Improvement:** Deploy TURN, add history/missed-call UI, device selectors, automated signaling/E2E tests, and a Redis-backed registry for multi-instance.
- **Docs:** See `docs/calling/`.

### 5.9 Group Chat — Status 6 / 3

- Tabs say "Groups"/"Communities", but there is no group model, endpoint, or UI.
- **Improvement:** Add only if product prioritizes communities.

---

## 6. Notifications

### 6.1 Like/Comment Notifications — Status 1

- **Implementation:** `notification.subscribers.ts` listens for `post.liked` and `comment.created`, skips self-actions, checks the receiver's `preferences.notifications`, calls `notificationService.notify`, which persists and emits.
- **Database:** `Notification` (`type: liked|comment`, sender, receiver, post, comment, message, isRead); preference lookup through `User.preferences.notifications`.
- **Limitations:** No friend-request/message/call notifications; `shared`/`newPost` enum values are unused; no deduplication/grouping; no retention policy.
- **Improvement:** Add friend/message events, grouping, dedupe windows.

### 6.2 Realtime Notification Popup — Status 1

- **Implementation:** `NotificationsProvider.jsx` owns the shared notification list and one socket subscription. `NavNotification.jsx` renders the bell, live unread badge, popup, and outside-click handling. `Notification.jsx` renders All/Unread tabs, structured rows, mark-all-read, per-item delete, and `View all`.
- **Behavior:** Real-time events prepend once, the badge updates even when the popup is closed, and the popup survives page changes.
- **Limitations:** No pagination; popup list is capped by scroll height.
- **Improvement:** Add pagination and grouped events.

### 6.3 Notification Page — Status 1

- **Implementation:** `NotificationPage.jsx` uses the shared provider, All/Unread filters, date groups (Today/Yesterday/Earlier), loading/error/empty states, mark-all-read, per-item delete, clear-all confirmation, and links to post details.
- **API:** `GET /api/notification`, `PATCH /api/notification/read-all`, `PATCH /api/notification/read/:id`, `DELETE /api/notification/:id`, `DELETE /api/notification/` (auth).
- **Limitations:** No pagination; no grouping of repeated like/comment events.
- **Improvement:** Add pagination and grouped notifications.

### 6.4 Mark Read / Delete / Clear All — Status 1

- **Implementation:** Shared provider actions call the APIs and update local state; page and popup stay consistent. `PATCH /read-all` is added for efficient bulk marking.
- **API:** `PATCH /api/notification/read-all`, `PATCH /api/notification/read/:id`, `DELETE /api/notification/:id`, `DELETE /api/notification/` (auth).
- **UI:** Popup and page both expose actions; unread count is derived from `isRead`.
- **Improvement:** Add optimistic updates for delete/clear and pagination.

### 6.5 Grouped Notifications — Status 6

- README claims grouping for multiple actions. No grouping logic exists.
- **Improvement:** Aggregate by `(receiver, type, post/actor set, time window)`.

### 6.6 Friend/Message/Call Notifications — Status 6

- No persisted notifications for these events. Calls only use transient socket events; messages use a transient `newMessageNotify`.
- **Improvement:** Add notification types and events, or explicitly scope notifications to likes/comments and update docs/README.

---

## 7. Search

### 7.1 User Search — Status 1

- **Description:** Search other users by name from the navbar.
- **Implementation:** `NavSearch.jsx` → `search.service.js` → `POST /api/auth/search`; backend `searchByName` uses a case-insensitive regex excluding the current user, returns name/imageUrl.
- **API:** `POST /api/auth/search` (auth; also `POST /api/search/users`).
- **Database:** `User`.
- **Limitations:** Unescaped regex (regex injection, invalid-pattern 500s, ReDoS), no pagination, unindexed scan, no debounce (search on click/Enter only), results limited by no explicit limit.
- **Missing:** Debounced suggestions, relationship state, pagination.
- **Improvement:** Escape input, add `limit`, add a text/name index or Atlas Search, debounce.

### 7.2 Post Search — Status 4

- Backend `$text` search exists at two endpoints; no UI. See §3.10.

### 7.3 Hashtag Search/Filter — Status 6

- README claims search users/posts/hashtags with category filters. No hashtag model, parsing, endpoints, or UI.

---

## 8. UI, Navigation, and UX

### 8.1 Responsive Layout — Status 2

- **Implementation:** `Layout.jsx` (desktop sidebars + mobile bottom nav), responsive Tailwind classes throughout; settings has a separate layout. `LeftSideBar.jsx` now contains the current-user profile card and active-state navigation. `RightSideBar.jsx` is shown on `/home` and `/newsfeeds` and renders real network data.
- **Limitations:** Dead links `/timeline`, `/account`, `/search`; mobile active state uses the global `location` object; the chat screen has no shared layout/navbar; duplicate Navbar in settings; some controls overflow on small screens.
- **Improvement:** Centralize route config, use `useLocation`, remove dead links.

### 8.2 Dark Mode — Status 3

- CSS variables for `.dark` and `next-themes` (only used by the sonner wrapper) exist; there is no theme provider or toggle, and many components hard-code light colors.
- **Improvement:** Add a provider/toggle and audit color tokens, or remove the unused dark tokens.

### 8.3 Skeletons/Loading States — Status 2

- Two post skeleton components; only the one in `components/Skeletons` is used. Comments show "Loading comments…"; chat shows an empty state; profiles/friends/search lack skeletons.
- **Improvement:** Standardize one skeleton set; add per-feature loading/error states.

### 8.4 Optimistic Updates — Status 2

- Likes are optimistic with rollback; comment counts are attempted but broken; messages await the socket echo; friend actions do not update lists.
- **Improvement:** Define a consistent mutation strategy (React Query or a small helper).

### 8.5 Error/Empty States — Status 2

- Some empty states exist (feed end, no friends, no notifications, empty chat); errors are mostly `console.error` + toast. No error boundary.
- **Improvement:** Add an error boundary, standardized error toasts, retry actions.

### 8.6 Accessibility — Status 2

- Icon-only buttons lack `aria-label`; clickable `div`/`span` elements are not keyboard accessible; images lack meaningful alt text in places; focus states are inconsistent.
- **Improvement:** Use semantic buttons/links, labels, keyboard handlers, and an a11y lint pass.

### 8.7 Branding/Metadata — Status 5

- Three names are in use: Gen-Z, Hell'O, Smart Learn. `index.html` references `/public/preview.png` and `/favicon.png`, which are not in `frontend/public` (no public directory exists).
- **Improvement:** Pick one brand, fix asset paths, update share copy.

---

## 9. Platform, Testing, and Operations

### 9.1 Automated Tests — Status 6

- Backend unit tests exist for calls, settings, and preference enforcement (`npm test`, 24 passing). There are no frontend component or browser/WebRTC tests; the CI workflow now runs backend typecheck/build/test and frontend lint/build.
- **Improvement:** Add Vitest + Supertest for API/service tests and React Testing Library for critical UI; start with auth, posts, friends, notifications, and socket auth.

### 9.2 CI — Status 1

- `.github/workflows/cicd.yml` has separate backend/frontend jobs. Backend runs install/typecheck/build/test; frontend runs install/lint/build.
- **Remaining:** Add frontend component tests and browser/WebRTC E2E jobs when those suites exist.

### 9.3 Documentation — Status 1

- Root README now reflects the as-built state and links the docs set. Architecture, API, database, features, debt, roadmap, calling, and AI workflow docs exist.
- `frontend/README.md` is still the Vite template.
- **Remaining:** Keep docs current and replace the frontend template README.

### 9.4 TypeScript Migration — Status 2

- Backend source is TypeScript and typechecks; frontend is JS/JSX; the migration is committed. `dist/` is generated.
- **Improvement:** Commit the migration as a dedicated change, then decide on frontend TS adoption.

### 9.5 Environment/Secret Hygiene — Status 2

- `.env` is gitignored and not tracked. `.env.example` is incomplete (no `PORT`, `NODE_ENV`, `CLIENT_URL_2..9`). Committed user media under `Backend/public/uploads/` is a privacy/repo-size issue.
- **Improvement:** Complete the example, purge uploaded media from tracking/history (with approval), add a pre-commit secret scan.

### 9.6 Observability — Status 6

- Only `console.log`/`console.error`; no request logging, correlation IDs, health endpoint, metrics, or error tracking.
- **Improvement:** Add structured logging, `/health`, and optional Sentry.

### 9.7 Background Jobs — Status 6

- Email, media processing, and notifications run inline in requests; no queue or scheduler.
- **Improvement:** Add a queue (BullMQ/pg-boss or provider) only when volume justifies it.

### 9.8 Database Migrations — Status 6

- No migration framework or scripts. Model edits are applied directly.
- **Improvement:** Adopt `migrate-mongo` or a versioned script folder before the next schema change.

### 9.9 Redundant/Debt Items — Status 7

- `frontend/src/socket.jsx` (unused, broken).
- Duplicate `PostSkeleton`.
- `getAllFriend()` service calling a nonexistent endpoint.
- `nodemailer` in frontend dependencies (unused).
- `@tanstack/react-query`, `next-themes` mostly unused.
- Backend `http` and `path` npm shims (Node built-ins), unused `nodemon`.
- Duplicate search endpoints and duplicated profile/highlight mounts.
- `assertObjectId` duplicated in `friend.validation.ts`.
- `allFriend`/`receivedRequest` arrays unbounded; `replied` schema unused.

---

## 10. Summary by Status

| Status | Features |
|---|---|
| **1 Fully implemented (basic)** | Register, login, session guard, create post, feed, like, comments CRUD, delete post, send/accept friend, friends/requests/users lists, 1:1 messaging, notification persistence/page, user search, other profile, own profile baseline |
| **2 Partial** | Logout, password reset, edit profile, highlights, settings-account display, realtime messaging, conversation list, message notifications, audio/video calling, friend suggestions/network sidebar, skeletons, optimistic updates, error states, responsive layout, env hygiene, TypeScript migration, docs |
| **3 UI only** | Settings privacy/security/notification pages, bookmarks icon, dark mode, group tabs |
| **4 API only** | Post edit backend, post search, block field |
| **5 Broken/inconsistent** | Settings forms, branding/metadata |
| **6 Not implemented** | Refresh tokens, email verification, roles, rate limiting/sanitization, privacy, hashtags, bookmarks, remove friend, typing, read receipts, online status, grouped notifications, admin/moderation, tests, observability, jobs, migrations |
| **7 Redundant** | Unused socket module, duplicate skeletons, dead friend service, unused dependencies, duplicate mounts/endpoints |

---

## 11. Feature Dependency Graph (high level)

```mermaid
flowchart TD
    AUTH[Auth + session] --> POSTS[Posts/feed]
    AUTH --> FRIENDS[Friends]
    AUTH --> MSG[Messaging]
    AUTH --> NOTIF[Notifications]
    FRIENDS --> PRIVACY[Post privacy]
    FRIENDS --> MSGPOLICY[Message authorization]
    POSTS --> COMMENTS[Comments]
    POSTS --> LIKE[Likes]
    LIKE --> NOTIF
    COMMENTS --> NOTIF
    MSG --> REALTIME[Realtime/Socket]
    NOTIF --> REALTIME
    REALTIME --> CALLS[Video calls]
    AUTH --> RESET[Password reset]
    POSTS --> SEARCH[Post search]
    POSTS --> HASHTAGS[Hashtags/trending]
    POSTS --> SAVED[Bookmarks]
```

---

## 12. Improvement Themes

1. **Truthfulness:** Align README and product copy with implemented behavior.
2. **Security before features:** socket auth, uploads, rate limits, reset delivery.
3. **Complete half-built features:** post edit/detail, notification actions, friend lifecycle, settings.
4. **Data discipline:** indexes, pagination, canonical counts, one source of truth for comments.
5. **Verification:** tests + CI before large refactors.
6. **UX consistency:** loading/error/empty states, accessible controls, a single design language.

---

## 13. README Claim vs Reality

| README claim | Reality |
|---|---|
| JWT with refresh tokens | Access cookie only; no refresh |
| Reset password via email | Implemented with Ethereal test SMTP; no real delivery |
| Cover photo | No field, no UI |
| Hashtags | Not implemented |
| Save/bookmark posts | Not implemented (icon only) |
| Nested comments with edit/delete/like | Top-level comments only; replies schema unused |
| Post privacy (Public/Friends/Only Me) | Not implemented |
| Trending posts feed | Not implemented; static panel removed |
| Remove friends | Not implemented |
| Typing indicator | Not implemented |
| Read receipts | Not implemented |
| Online/offline status | Not implemented (fake dot) |
| Video calls | Implemented for one-to-one friend calls; TURN/history/device selection/testing still pending |
| Real-time notifications for friend requests/messages/calls | Likes/comments persisted; messages transient; friend/call absent |
| Mark notifications read/unread | Implemented in the popup and page |
| Grouped notifications | Not implemented |
| Search posts/hashtags with filters | User search only; post search API has no UI; no hashtags |
| Skeleton loaders for posts/comments/chat | Post skeleton only |
| Optimistic updates for likes/comments | Likes only; comment count broken |
| Input sanitization / rate limiting / role-based access | None implemented |
| Admin analytics / moderation / recommendation | Not implemented |
