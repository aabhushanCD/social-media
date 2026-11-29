import crypto from "node:crypto";

import { getClientUrl } from "../../config/env.js";

export const createRawToken = () => crypto.randomBytes(32).toString("hex");

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const buildAuthLink = (path: string) =>
  `${getClientUrl()}${path.startsWith("/") ? path : `/${path}`}`;

export const tokenExpiry = (minutes: number) =>
  new Date(Date.now() + minutes * 60 * 1000);
