import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config();

cloudinary.config({
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET_KEY,
  cloud_name: process.env.CLOUD_NAME,
});

export const uploadMedia = async (file: string) => {
  try {
    const ext = path.extname(file).toLowerCase();

    let resourceType: "image" | "video" | "raw" = "image";

    if (ext === ".pdf" || ext === ".doc" || ext === ".docx" || ext === ".txt") {
      resourceType = "raw";
    } else if (
      ext === ".mp4" ||
      ext === ".mov" ||
      ext === ".avi" ||
      ext === ".mkv"
    ) {
      resourceType = "video";
    }

    const uploadResponse = await cloudinary.uploader.upload(file, {
      resource_type: resourceType,
      folder: "socialMedia/posts",
    });

    fs.unlink(file, (err) => {
      if (err) console.error("Failed to delete local file:", err);
      else console.log("Local file deleted:", file);
    });

    return uploadResponse;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Cloudinary Upload Error:", message);
    throw error;
  }
};

export const deleteMedia = async (publicId: string) => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.log(error);
  }
};

export const deleteVideo = async (publicId: string) => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
  } catch (error) {
    console.log(error);
  }
};
