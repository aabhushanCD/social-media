import path from "path";

import { ValidationError } from "../errors/app-error.js";

export type MediaType = "image" | "video";

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  mimetype: string;
  size: number;
  path?: string;
}

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/x-msvideo",
]);

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".webm", ".mkv", ".avi"]);

const positiveInteger = (
  value: string | number | undefined,
  fallback: number,
) => {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const getUploadLimits = () => {
  const imageMb = positiveInteger(process.env.UPLOAD_MAX_IMAGE_MB, 10);
  const videoMb = positiveInteger(process.env.UPLOAD_MAX_VIDEO_MB, 50);

  return {
    imageBytes: imageMb * 1024 * 1024,
    videoBytes: videoMb * 1024 * 1024,
    imageMb,
    videoMb,
    postFiles: positiveInteger(process.env.UPLOAD_MAX_POST_FILES, 10),
  };
};

const normalizeMimeType = (mimeType: string) =>
  mimeType.toLowerCase().split(";")[0].trim();

export const resolveMediaType = (
  mimeType: string,
  originalName: string,
): MediaType | null => {
  const mime = normalizeMimeType(mimeType);
  const extension = path.extname(originalName).toLowerCase();

  if (IMAGE_MIME_TYPES.has(mime) && IMAGE_EXTENSIONS.has(extension)) {
    return "image";
  }

  if (VIDEO_MIME_TYPES.has(mime) && VIDEO_EXTENSIONS.has(extension)) {
    return "video";
  }

  return null;
};

export const resolveMediaTypeFromFilename = (
  fileName: string,
): MediaType | null => {
  const extension = path.extname(fileName).toLowerCase();

  if (IMAGE_EXTENSIONS.has(extension)) {
    return "image";
  }

  if (VIDEO_EXTENSIONS.has(extension)) {
    return "video";
  }

  return null;
};

export const safeExtension = (originalName: string, type: MediaType) => {
  const extension = path.extname(originalName).toLowerCase();
  const allowed =
    type === "image"
      ? IMAGE_EXTENSIONS.has(extension)
      : VIDEO_EXTENSIONS.has(extension);

  return allowed ? extension : type === "image" ? ".jpg" : ".mp4";
};

export const assertUploadedFiles = ({
  files,
  allowedTypes,
  maxFiles,
}: {
  files: UploadedFile[];
  allowedTypes: MediaType[];
  maxFiles?: number;
}) => {
  if (maxFiles !== undefined && files.length > maxFiles) {
    throw new ValidationError(`You can upload at most ${maxFiles} file(s)`);
  }

  const limits = getUploadLimits();
  const allowed = new Set(allowedTypes);

  for (const file of files) {
    const type = resolveMediaType(file.mimetype, file.originalname);

    if (!type) {
      throw new ValidationError(
        "Only supported image and video files can be uploaded",
      );
    }

    if (!allowed.has(type)) {
      throw new ValidationError(`${type} uploads are not allowed here`);
    }

    const maxBytes = type === "image" ? limits.imageBytes : limits.videoBytes;
    const maxLabel = type === "image" ? limits.imageMb : limits.videoMb;

    if (Number(file.size ?? 0) > maxBytes) {
      throw new ValidationError(
        `${type} uploads must be ${maxLabel} MB or less`,
      );
    }
  }
};
