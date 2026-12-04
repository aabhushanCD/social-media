import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

import { ValidationError } from "../shared/errors/app-error.js";
import { removeTempFiles } from "../shared/media/temp-file.js";
import {
  resolveMediaTypeFromFilename,
  type MediaType,
} from "../shared/media/upload-policy.js";

dotenv.config();

cloudinary.config({
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET_KEY,
  cloud_name: process.env.CLOUD_NAME,
});

export const uploadMedia = async (
  filePath: string,
  requestedType?: MediaType,
) => {
  const type = requestedType ?? resolveMediaTypeFromFilename(filePath);

  if (!type) {
    throw new ValidationError("Unsupported media type");
  }

  try {
    return await cloudinary.uploader.upload(filePath, {
      resource_type: type === "video" ? "video" : "image",
      folder: "socialMedia/posts",
    });
  } catch (error) {
    console.error("Cloudinary upload failed");
    throw error;
  } finally {
    await removeTempFiles([filePath]);
  }
};

export const deleteMedia = async (publicId: string) => {
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch {
    console.error("Cloudinary delete failed");
    return false;
  }
};

export const deleteVideo = async (publicId: string) => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
    return true;
  } catch {
    console.error("Cloudinary video delete failed");
    return false;
  }
};
