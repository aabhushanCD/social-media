import type { NextFunction, Request, Response } from "express";

type RateLimiterOptions = {
  windowMs: number;
  max: number;
  message?: string;
};

type Bucket = {
  count: number;
  resetAt: number;
};

export const createRateLimiter = ({
  windowMs,
  max,
  message = "Too many requests. Please try again later.",
}: RateLimiterOptions) => {
  const buckets = new Map<string, Bucket>();
  let requestsSinceSweep = 0;

  const sweepExpired = (now: number) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  };

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();

    requestsSinceSweep += 1;

    if (requestsSinceSweep % 500 === 0) {
      sweepExpired(now);
    }

    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (current.count >= max) {
      res.setHeader(
        "Retry-After",
        String(Math.max(1, Math.ceil((current.resetAt - now) / 1000))),
      );

      return res.status(429).json({
        success: false,
        message,
      });
    }

    current.count += 1;
    return next();
  };
};
