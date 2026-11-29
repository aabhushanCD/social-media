import { UnauthorizedError } from "../../shared/errors/app-error.js";

export const createHighlightController = ({ highlightService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async addHighlight(req, res) {
      const result = await highlightService.addHighlight({
        userId: getUserId(req),
        postId: req.body.postId,
        mediaIndex: req.body.mediaIndex,
        memo: req.body.memo,
        type: req.body.type,
      });

      return res.status(200).json({ success: true, ...result });
    },

    async getHighlights(req, res) {
      const highlights = await highlightService.getHighlights(getUserId(req));
      return res.status(200).json({ success: true, highlights });
    },

    async deleteHighlight(req, res) {
      const result = await highlightService.deleteHighlight({
        userId: getUserId(req),
        highlightId: req.params.highlightId,
      });

      return res.status(200).json({
        success: true,
        message: "Highlight deleted",
        ...result,
      });
    },
  };
};
