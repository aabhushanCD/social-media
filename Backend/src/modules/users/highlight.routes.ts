import { Router } from "express";
import { asyncHandler } from "../../shared/http/async-handler.js";

export const createHighlightRouter = ({ highlightController, verifyToken }) => {
  const router = Router();

  router.post(
    "/addHighlight",
    verifyToken,
    asyncHandler(highlightController.addHighlight),
  );
  router.get(
    "/getHighlights",
    verifyToken,
    asyncHandler(highlightController.getHighlights),
  );
  router.delete(
    "/deleteHighlight/:highlightId",
    verifyToken,
    asyncHandler(highlightController.deleteHighlight),
  );

  return router;
};
