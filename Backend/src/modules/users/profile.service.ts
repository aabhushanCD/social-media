import {
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import type { MediaUploadResult } from "../../shared/types/media.js";
import {
  assertUploadedFiles,
  resolveMediaType,
} from "../../shared/media/upload-policy.js";
import { isPostVisibleToViewer } from "../posts/post.policy.js";
import { mapAuthUser, mapHighlights, mapProfileUser } from "./user.mapper.js";
import type { ProfileUpdateInput } from "./user.types.js";

const validateName = (name: string) => {
  const trimmed = name.trim();

  if (!trimmed) {
    throw new ValidationError("Name cannot be empty");
  }

  if (trimmed.length > 80) {
    throw new ValidationError("Name must be 80 characters or less");
  }

  return trimmed;
};

const validateBio = (bio: string) => {
  const trimmed = bio.trim();

  if (trimmed.length > 50) {
    throw new ValidationError("Bio must be 50 characters or less");
  }

  return trimmed;
};

const validateAddress = (address: string) => {
  const trimmed = address.trim();

  if (trimmed.length > 200) {
    throw new ValidationError("Address must be 200 characters or less");
  }

  return trimmed;
};

const normalizePhoneNumber = (phoneNumber: string | number) => {
  const digits = String(phoneNumber).replace(/\s+/g, "");

  if (!digits) {
    return null;
  }

  if (!/^[0-9]{7,15}$/.test(digits)) {
    throw new ValidationError("Phone number must contain 7 to 15 digits");
  }

  return Number(digits);
};

export const createProfileService = ({
  userRepository,
  postService,
  friendService,
  mediaService,
}) => ({
  async getUserProfile(requesterId, userId) {
    assertObjectId(userId, "user id");
    const user = await userRepository.findProfileById(userId);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    const isSelf = String(requesterId) === String(userId);
    const visibility = user.preferences?.privacy?.profileVisibility ?? "public";
    const areFriends = isSelf
      ? false
      : await friendService.areFriends(requesterId, userId);

    if (!isSelf && visibility === "friends" && !areFriends) {
      const totalFriends = await friendService.countFriends(userId);

      return {
        user: mapProfileUser(user, totalFriends),
        posts: [],
        highlights: [],
        restricted: true,
      };
    }

    const [posts, totalFriends] = await Promise.all([
      postService.getPostsByCreator(requesterId, userId, {
        isFriend: areFriends,
      }),
      friendService.countFriends(userId),
    ]);

    const visibleHighlights = (user.highlight || []).filter((highlight) =>
      isPostVisibleToViewer({
        visibility: highlight.post?.visibility,
        creatorId: userId,
        viewerId: requesterId,
        isFriend: areFriends,
      }),
    );

    return {
      user: mapProfileUser(user, totalFriends),
      posts,
      highlights: mapHighlights(visibleHighlights),
      restricted: false,
    };
  },

  async updateProfile({
    userId,
    name,
    bio,
    phoneNumber,
    address,
    file,
  }: ProfileUpdateInput) {
    if (
      !file &&
      name === undefined &&
      bio === undefined &&
      phoneNumber === undefined &&
      address === undefined
    ) {
      throw new ValidationError("Nothing changed");
    }

    const updates: Record<string, unknown> = {};
    let uploadedAvatar: MediaUploadResult | undefined;
    let previousAvatar: { imageUrl?: string; imagePublicId?: string } | null =
      null;

    const removeUploadedAvatar = async () => {
      if (uploadedAvatar?.public_id) {
        await mediaService.delete?.({
          publicId: uploadedAvatar.public_id,
          type: "image",
          url: uploadedAvatar.secure_url,
        });
      }
    };

    if (name !== undefined) {
      updates.name = validateName(name);
    }

    if (bio !== undefined) {
      updates.bio = validateBio(bio);
    }

    if (address !== undefined) {
      updates.address = validateAddress(address);
    }

    if (phoneNumber !== undefined) {
      updates.phoneNumber = normalizePhoneNumber(phoneNumber);
    }

    if (file) {
      try {
        assertUploadedFiles({
          files: [file],
          allowedTypes: ["image"],
          maxFiles: 1,
        });

        const type = resolveMediaType(file.mimetype, file.originalname);

        if (!file.path || !type) {
          throw new ValidationError("Uploaded file is missing or invalid");
        }

        uploadedAvatar = await mediaService.upload(file.path, type);

        if (!uploadedAvatar?.secure_url) {
          throw new ValidationError("Image upload failed");
        }
      } catch (error) {
        await mediaService.cleanupFiles?.([file]);
        throw error;
      }

      updates.imageUrl = uploadedAvatar.secure_url;
      updates.imagePublicId = uploadedAvatar.public_id ?? null;
      previousAvatar = (await userRepository.findAvatarById?.(userId)) ?? null;
    }

    let user;

    try {
      user = await userRepository.updateProfile(userId, updates);
    } catch (error) {
      await removeUploadedAvatar();
      throw error;
    }

    if (!user) {
      await removeUploadedAvatar();
      throw new NotFoundError("User not found");
    }

    if (
      previousAvatar?.imagePublicId &&
      previousAvatar.imagePublicId !== uploadedAvatar?.public_id
    ) {
      await mediaService.delete?.({
        publicId: previousAvatar.imagePublicId,
        type: "image",
        url: previousAvatar.imageUrl,
      });
    }

    return mapAuthUser(user);
  },
});
