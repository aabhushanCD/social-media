import {
  deleteMedia,
  deleteVideo,
  uploadMedia,
} from "../../util/cloudinary.js";
import type { StoredMedia } from "../types/media.js";

const deleteOne = async (media: StoredMedia) => {
  if (!media?.publicId) {
    return;
  }

  if (media.type === "video") {
    return deleteVideo(media.publicId);
  }

  return deleteMedia(media.publicId);
};

export const createMediaService = () => ({
  upload: uploadMedia,
  delete: deleteOne,

  async deleteMany(media: StoredMedia[] = []) {
    await Promise.all(media.filter(Boolean).map((item) => deleteOne(item)));
  },
});
