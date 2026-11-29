import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";
import { mapHighlights } from "./user.mapper.js";
import type { HighlightInput } from "./user.types.js";

export const createHighlightService = ({ userRepository, postService }) => ({
  async addHighlight({
    userId,
    postId,
    mediaIndex,
    memo,
    type,
  }: HighlightInput) {
    assertObjectId(postId, "post id");

    if (mediaIndex == null || !memo || !type) {
      throw new ValidationError("All fields are required");
    }

    if (!["image", "video"].includes(type)) {
      throw new ValidationError("Invalid highlight type");
    }

    if (String(memo).length > 24) {
      throw new ValidationError("Highlight memo must be 24 characters or less");
    }

    const post = await postService.getSinglePost(postId, userId);
    const creatorId = post.creatorId?._id ?? post.creatorId;

    if (String(creatorId) !== String(userId)) {
      throw new ForbiddenError("You can only highlight your own posts");
    }

    const highlight = {
      post: postId,
      meidaIndex: Number(mediaIndex),
      memo,
      type,
    };

    const user = await userRepository.addHighlight(userId, highlight);

    if (!user) {
      throw new NotFoundError("User not found");
    }

    return { message: "Highlight added successfully" };
  },

  async getHighlights(userId) {
    const user = await userRepository.findHighlights(userId);

    if (!user?.highlight?.length) {
      throw new NotFoundError("No highlights found");
    }

    return mapHighlights(user.highlight);
  },

  async deleteHighlight({ userId, highlightId }) {
    assertObjectId(highlightId, "highlight id");
    const user = await userRepository.removeHighlight(userId, highlightId);

    if (!user) {
      throw new NotFoundError("Highlight not found");
    }

    return { highlightId };
  },
});
