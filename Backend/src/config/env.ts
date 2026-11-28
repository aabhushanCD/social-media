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
