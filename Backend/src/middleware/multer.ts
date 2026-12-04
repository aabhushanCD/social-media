import { randomUUID } from "crypto";
import path from "path";
import multer from "multer";
import type { NextFunction, Request, Response } from "express";

import { ValidationError } from "../shared/errors/app-error.js";
import { removeTempFiles } from "../shared/media/temp-file.js";
import {
  getUploadLimits,
  resolveMediaType,
  safeExtension,
  type MediaType,
} from "../shared/media/upload-policy.js";

const UPLOAD_DIRECTORY = "public/uploads";

type RequestWithTempPaths = Request & { tempUploadPaths?: string[] };

const trackTempPath = (req: Request, fileName: string) => {
  const request = req as RequestWithTempPaths;
  request.tempUploadPaths ??= [];
  request.tempUploadPaths.push(path.join(UPLOAD_DIRECTORY, fileName));
};

const cleanupTempPaths = async (req: Request) => {
  const request = req as RequestWithTempPaths;
  const paths = request.tempUploadPaths ?? [];
  request.tempUploadPaths = [];
  await removeTempFiles(paths);
};

const normalizeUploadError = (
  error: unknown,
  field: string,
  maxFiles: number,
) => {
  if (error instanceof ValidationError) {
    return error;
  }

  const uploadError = error as {
    name?: string;
    code?: string;
    message?: string;
  };

  if (uploadError?.name === "MulterError") {
    if (uploadError.code === "LIMIT_FILE_COUNT") {
      return new ValidationError(`You can upload at most ${maxFiles} file(s)`);
    }

    if (uploadError.code === "LIMIT_FILE_SIZE") {
      return new ValidationError("Uploaded file is too large");
    }

    if (uploadError.code === "LIMIT_UNEXPECTED_FILE") {
      return new ValidationError(`Unexpected upload field; expected ${field}`);
    }

    return new ValidationError(uploadError.message || "Invalid upload");
  }

  return error;
};

const createUploader = ({
  field,
  maxFiles,
  allowedTypes,
}: {
  field: string;
  maxFiles: number;
  allowedTypes: MediaType[];
}) => {
  const limits = getUploadLimits();

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIRECTORY),
    filename: (req, file, cb) => {
      const type = resolveMediaType(file.mimetype, file.originalname);
      const extension = type
        ? safeExtension(file.originalname, type)
        : path.extname(file.originalname).toLowerCase();
      const fileName = `${field}-${Date.now()}-${randomUUID()}${extension}`;

      trackTempPath(req, fileName);
      cb(null, fileName);
    },
  });

  const multerInstance = multer({
    storage,
    limits: {
      files: maxFiles,
      fileSize: Math.max(limits.imageBytes, limits.videoBytes),
    },
    fileFilter: (_req, file, cb) => {
      const type = resolveMediaType(file.mimetype, file.originalname);

      if (!type) {
        cb(
          new ValidationError(
            "Only supported image and video files can be uploaded",
          ),
        );
        return;
      }

      if (!allowedTypes.includes(type)) {
        cb(new ValidationError(`${type} uploads are not allowed here`));
        return;
      }

      cb(null, true);
    },
  });

  const uploadMiddleware =
    maxFiles === 1
      ? multerInstance.single(field)
      : multerInstance.array(field, maxFiles);

  return (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware(req, res, async (error) => {
      if (error) {
        await cleanupTempPaths(req);
        next(normalizeUploadError(error, field, maxFiles));
        return;
      }

      next();
    });
  };
};

export const uploadPostMedia = createUploader({
  field: "media",
  maxFiles: getUploadLimits().postFiles,
  allowedTypes: ["image", "video"],
});

export const uploadCommentImage = createUploader({
  field: "file",
  maxFiles: 1,
  allowedTypes: ["image"],
});

export const uploadProfileImage = createUploader({
  field: "profile",
  maxFiles: 1,
  allowedTypes: ["image"],
});

export const uploadMessageMedia = createUploader({
  field: "media",
  maxFiles: 1,
  allowedTypes: ["image", "video"],
});

export default uploadPostMedia;
