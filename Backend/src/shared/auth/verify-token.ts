import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { getJwtSecret } from "../../config/env.js";

dotenv.config();

type TokenPayload = {
  userId?: string;
  purpose?: string;
  tokenVersion?: number;
};

export const createVerifyToken = ({ userRepository }) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const accessToken = req.cookies?.accessToken as string | undefined;

      if (!accessToken) {
        return res.status(401).json({ message: "No token provided" });
      }

      const decoded = jwt.verify(accessToken, getJwtSecret()) as TokenPayload;

      if (!decoded?.userId) {
        return res.status(401).json({ message: "UnAuthorized" });
      }

      if (decoded.purpose && decoded.purpose !== "access") {
        return res.status(401).json({ message: "Invalid token purpose" });
      }

      const user = await userRepository.findAuthVersion(decoded.userId);

      if (!user) {
        return res.status(401).json({ message: "Invalid token" });
      }

      if (
        Number(decoded.tokenVersion ?? 0) !== Number(user.tokenVersion ?? 0)
      ) {
        return res.status(401).json({ message: "Session expired" });
      }

      req.user = {
        ...decoded,
        userId: decoded.userId,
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
};
