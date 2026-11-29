import dotenv from "dotenv";
dotenv.config({ path: ".env" });
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { ConnectDB } from "./src/db/ConnectDb.js";
import { server, app, io } from "./socketIo.js";
import { allowedOrigins } from "./constant.js";
import User from "./src/modules/users/user.model.js";
import { createVerifyToken } from "./src/shared/auth/verify-token.js";
import { createUserRepository } from "./src/modules/users/user.repository.js";
import { createUserService } from "./src/modules/users/user.service.js";
import { createAuthModule } from "./src/modules/auth/auth.module.js";
import { createFriendModule } from "./src/modules/friends/friend.module.js";
import { createPostModule } from "./src/modules/posts/post.module.js";
import { createMessageModule } from "./src/modules/messages/message.module.js";
import { createNotificationModule } from "./src/modules/notifications/notification.module.js";
import { createCallModule } from "./src/modules/calls/call.module.js";
import { createProfileModule } from "./src/modules/users/profile.module.js";
import { createSettingsModule } from "./src/modules/settings/settings.module.js";
import { createSearchModule } from "./src/modules/search/search.module.js";
import { createMediaService } from "./src/shared/media/media.service.js";
import { createEventBus } from "./src/shared/events/event-bus.js";
import { createRealtimeService } from "./src/shared/realtime/realtime.service.js";
import { asyncHandler } from "./src/shared/http/async-handler.js";
import {
  errorHandler,
  notFoundHandler,
} from "./src/shared/http/error-handler.js";

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like Postman or curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ strict: false }));
app.use(express.urlencoded({ extended: true }));
app.use(express.text({ type: "text/plain" }));
const PORT = Number(process.env.PORT ?? 8000);

const userRepository = createUserRepository({ UserModel: User });
const userService = createUserService({ userRepository });
const verifyToken = createVerifyToken({ userRepository });
const eventBus = createEventBus();
const mediaService = createMediaService();
const realtime = createRealtimeService({ io });

const authModule = createAuthModule({ verifyToken });
const friendModule = createFriendModule({ userService, verifyToken });
const postModule = createPostModule({
  mediaService,
  eventBus,
  friendService: friendModule.service,
  verifyToken,
});
const notificationModule = createNotificationModule({
  realtime,
  eventBus,
  userService,
  verifyToken,
});
const callModule = createCallModule({
  io,
  userService,
  friendService: friendModule.service,
  realtime,
  verifyToken,
});
const messageModule = createMessageModule({
  userService,
  friendService: friendModule.service,
  mediaService,
  realtime,
  verifyToken,
});
const profileModule = createProfileModule({
  userRepository,
  postService: postModule.postService,
  friendService: friendModule.service,
  mediaService,
  verifyToken,
});
const settingsModule = createSettingsModule({
  userRepository,
  verifyToken,
});
const searchModule = createSearchModule({
  userService,
  postService: postModule.postService,
  verifyToken,
});

app.use("/api/auth", authModule.router);
app.use("/api/auth", profileModule.profileRouter);
app.use("/api/auth", profileModule.highlightRouter);
app.use("/api/profile", profileModule.profileRouter);
app.use("/api/highlight", profileModule.highlightRouter);
app.use("/api/post", postModule.router);
app.use("/api/friend", friendModule.router);
app.use("/api/message", messageModule.router);
app.use("/api/notification", notificationModule.router);
app.use("/api/call", callModule.router);
app.use("/api/settings", settingsModule.router);
app.use("/api/search", searchModule.router);
app.post(
  "/api/auth/search",
  verifyToken,
  asyncHandler(searchModule.controller.searchUsers),
);

app.use(notFoundHandler);
app.use(errorHandler);

ConnectDB()
  .then(() => {
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`✅ Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to database", err);
    process.exit(1); // stop the server if DB fails
  });
