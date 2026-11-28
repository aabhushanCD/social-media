import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { getJwtSecret } from "../../config/env.js";

dotenv.config();

type TokenPayload = {
  userId?: string;
  purpose?: string;
};

export const verifyToken = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const accessToken = req.cookies?.accessToken as string | undefined;

    if (!accessToken) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(accessToken, getJwtSecret()) as TokenPayload;

    if (!decoded) {
      return res.status(401).json({ message: "UnAuthorized" });
    }

    // Password-reset tokens must never authenticate normal API requests.
    if (decoded.purpose && decoded.purpose !== "access") {
      return res.status(401).json({ message: "Invalid token purpose" });
    }

    req.user = {
      ...decoded,
      userId: decoded.userId as string,
    };
    req.userId = decoded.userId;

    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("JWT verification failed:", message);

    if (error instanceof Error && error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired" });
    }

    return res.status(401).json({ message: "Invalid token" });
  }
};
