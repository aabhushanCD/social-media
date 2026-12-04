import {
  deleteMedia,
  deleteVideo,
  uploadMedia,
} from "../../util/cloudinary.js";
import { removeTempFiles } from "./temp-file.js";
import type { MediaType, UploadedFile } from "./upload-policy.js";
import type { StoredMedia } from "../types/media.js";

const deleteOne = async (media: Pick<StoredMedia, "publicId" | "type">) => {
  if (!media?.publicId) {
    return;
  }

  if (media.type === "video") {
    return deleteVideo(media.publicId);
  }

  return deleteMedia(media.publicId);
};

export const createMediaService = () => ({
  upload: (filePath: string, type?: MediaType) => uploadMedia(filePath, type),
  delete: deleteOne,

  async deleteMany(media: StoredMedia[] = []) {
    await Promise.all(media.filter(Boolean).map((item) => deleteOne(item)));
  },

  async cleanupFiles(files: UploadedFile[] = []) {
    await removeTempFiles(files.map((file) => file.path));
  },
});
