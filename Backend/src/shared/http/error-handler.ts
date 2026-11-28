import type { NextFunction, Request, Response } from "express";
import { AppError, ValidationError } from "../errors/app-error.js";

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  next(
    new AppError(`Route not found: ${req.method} ${req.originalUrl}`, {
      statusCode: 404,
      code: "ROUTE_NOT_FOUND",
    }),
  );
};

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    return next(error);
  }

  let normalizedError: unknown = error;

  if (error instanceof Error && error.name === "CastError") {
    normalizedError = new ValidationError(
      `Invalid value for ${(error as Error & { path?: string }).path}`,
    );
  } else if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    normalizedError = new AppError("A record with that value already exists", {
      statusCode: 409,
      code: "DUPLICATE_KEY",
    });
  }

  const appError =
    normalizedError instanceof AppError ? normalizedError : undefined;
  const statusCode = appError?.statusCode ?? 500;

  if (statusCode >= 500) {
    console.error("Unhandled server error:", normalizedError);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : appError?.message || "Request failed",
    code: appError?.code ?? "INTERNAL_ERROR",
    ...(appError?.details ? { errors: appError.details } : {}),
  });
};
