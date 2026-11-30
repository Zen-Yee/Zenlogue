import { httpError } from "../utils/httpError.js";
import { isUuid } from "../utils/validators.js";

export const requireOwnership = (
  findResource,
  { ownerField = "author_id", attachAs = "resource" } = {}
) => {
  return async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isUuid(id)) return next(httpError(404, "Not found"));

      const resource = await findResource(id);

      const isOwner = resource && resource[ownerField] === req.user.userId;
      const isAdmin = req.user.role === "admin";

      if (!resource || (!isOwner && !isAdmin)) return next(httpError(404, "Not found"));

      req[attachAs] = resource;
      next();
    } catch (err) {
      next(err);
    }
  };
};