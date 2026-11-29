import { ValidationError } from "../../shared/errors/app-error.js";
import type { SearchUsersInput } from "./search.types.js";

export const createSearchService = ({ userService, postService }) => ({
  async searchUsers({ text, userId }: SearchUsersInput) {
    const query = text?.trim();

    if (!query) {
      throw new ValidationError("Please enter something");
    }

    return userService.searchUsers(query, userId);
  },

  async searchPosts(searchPost, userId) {
    return postService.getSearchedPost(searchPost, userId);
  },
});
