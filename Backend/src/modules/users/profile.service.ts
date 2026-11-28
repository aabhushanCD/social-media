import {
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import { mapAuthUser, mapHighlights, mapProfileUser } from "./user.mapper.js";
import type { ProfileUpdateInput } from "./user.types.js";

export const createProfileService = ({
  userRepository,
  postService,
  friendService,
  mediaService,
}) => ({
  async getUserProfile(userId) {
    assertObjectId(userId, "user id");
    const user = await userRepository.findProfileById(userId);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    const [posts, totalFriends] = await Promise.all([
      postService.getPostsByCreator(userId),
      friendService.countFriends(userId),
    ]);

    return {
      user: mapProfileUser(user, totalFriends),
      posts,
      highlights: mapHighlights(user.highlight || []),
    };
  },

  async updateProfile({ userId, name, bio, file }: ProfileUpdateInput) {
    if (!file && !name && !bio) {
      throw new ValidationError("Nothing changed");
    }

    const updates: Record<string, unknown> = {};

    if (file) {
      const uploaded = await mediaService.upload(file.path);

      if (!uploaded?.secure_url) {
        throw new ValidationError("Image upload failed");
      }

      updates.imageUrl = uploaded.secure_url;
    }

    if (name) {
      updates.name = name.trim();
    }

    if (bio) {
      updates.bio = bio.trim();
    }

    const user = await userRepository.updateProfile(userId, updates);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    return mapAuthUser(user);
  },
});
