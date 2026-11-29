import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createSearchController = ({ searchService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async searchUsers(req, res) {
      const users = await searchService.searchUsers({
        text: req.body.text,
        userId: getUserId(req),
      });

      return res.status(200).json({
        message: users.length > 0 ? "Users found" : "No users found",
        success: true,
        users,
      });
    },

    async searchPosts(req, res) {
      const result = await searchService.searchPosts(
        req.body.searchPost,
        getUserId(req),
      );
      return res.status(200).json({ success: true, ...result });
    },
  };
};
