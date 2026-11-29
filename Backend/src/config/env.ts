export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
};

export const getMongoUri = (): string => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not configured");
  }

  return uri;
};

export const getPort = (): number => {
  const port = Number(process.env.PORT ?? 8000);
  return Number.isFinite(port) ? port : 8000;
};

export const getClientUrl = (): string => {
  const url = process.env.CLIENT_URL ?? process.env.CLIENT_URL_1;

  if (!url) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CLIENT_URL is not configured");
    }

    return "http://localhost:5173";
  }

  return url.replace(/\/+$/, "");
};

export const getAppName = (): string =>
  process.env.APP_NAME?.trim() || "Hello's";

export const getMailFrom = (): string =>
  process.env.MAIL_FROM?.trim() || `"Hello's" <no-reply@localhost>`;
