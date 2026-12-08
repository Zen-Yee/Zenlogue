import { httpError } from "../utils/httpError.js";
import { isUuid } from "../utils/validators.js";

/**
 * Allows the request only if the logged-in user owns the resource.
 * Must run after authMiddleware, which sets req.user.
 *
 * @param {(id: string) => Promise<object|null>} findResource  loads the row by id (must exclude soft-deleted)
 * @param {object} options
 * @param {string} options.ownerField  column holding the owner's user id
 * @param {string} options.attachAs    property name on req for the loaded row
 */

export const requireOwnership = (
  findResource,
  { ownerField = "author_id", attachAs = "resource", paramName = "id"  } = {}
) => {
  return async (req, res, next) => {
    try {
      const { id } = req.params[paramName];
      if (!isUuid(id)) return next(httpError(404, "Not found"));

      const resource = await findResource(id);

      // Same 404 for "doesn't exist", "deleted" and "not yours",
      // so the response never confirms that someone else's post exists
      if (!resource || resource[ownerField] !== req.user.userId) {
        return next(httpError(404, "Not found"));
      }

      if (!resource || (!isOwner && !isAdmin)) return next(httpError(404, "Not found"));

      req[attachAs] = resource;
      next();
    } catch (err) {
      next(err);
    }
  };
};