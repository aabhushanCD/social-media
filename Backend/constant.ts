import dotenv from "dotenv";

dotenv.config();

export const allowedOrigins = [
  process.env.CLIENT_URL_1,
  process.env.CLIENT_URL_2,
  process.env.CLIENT_URL_3,
  process.env.CLIENT_URL_4,
  process.env.CLIENT_URL_5,
  process.env.CLIENT_URL_6,
  process.env.CLIENT_URL_7,
  process.env.CLIENT_URL_8,
  process.env.CLIENT_URL_9,
]
  .filter((origin): origin is string => Boolean(origin))
  .map((origin) => origin.replace(/\/$/, ""));
