import { Server } from "socket.io";
import http from "http";
import express from "express";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { allowedOrigins } from "./constant.js";
import { getJwtSecret } from "./src/config/env.js";
import User from "./src/modules/users/user.model.js";

dotenv.config();

const readCookie = (header: string | undefined, name: string) => {
  if (!header) {
    return undefined;
  }

  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return rest.join("=");
      }
    }
  }

  return undefined;
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

io.use(async (socket, next) => {
  const token = readCookie(socket.handshake.headers.cookie, "accessToken");

  if (!token) {
    return next(new Error("Unauthorized"));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      userId?: string;
      purpose?: string;
      tokenVersion?: number;
    };

    if (!decoded.userId || (decoded.purpose && decoded.purpose !== "access")) {
      return next(new Error("Unauthorized"));
    }

    const user = await User.findById(decoded.userId)
      .select("_id tokenVersion")
      .lean();

    if (
      !user ||
      Number(decoded.tokenVersion ?? 0) !== Number(user.tokenVersion ?? 0)
    ) {
      return next(new Error("Unauthorized"));
    }

    socket.data.userId = String(decoded.userId);
    return next();
  } catch {
    return next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.data.userId as string | undefined;

  if (!userId) {
    socket.disconnect(true);
    return;
  }

  socket.join(userId);
  console.log(`Socket connected for user ${userId}`);

  socket.on("disconnect", () => {
    console.log(`Socket disconnected for user ${userId}`);
  });
});

export { io, server, app };
