import { createSearchController } from "./search.controller.js";
import { createSearchRouter } from "./search.routes.js";
import { createSearchService } from "./search.service.js";

export const createSearchModule = ({
  userService,
  postService,
  verifyToken,
}) => {
  const searchService = createSearchService({ userService, postService });
  const searchController = createSearchController({ searchService });

  return {
    router: createSearchRouter({ searchController, verifyToken }),
    controller: searchController,
    service: searchService,
  };
};
