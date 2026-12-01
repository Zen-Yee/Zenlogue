import { httpError } from "../utils/httpError.js";

const ROLE_RANK = { user: 1, author: 2, admin: 3 };

// Passes if the logged-in user's role is minRole or higher
export const requireRole = (minRole) => (req, res, next) => {
  if ((ROLE_RANK[req.user?.role] ?? 0) < ROLE_RANK[minRole]) {
    return next(httpError(403, "You do not have permission to do this"));
  }
  next();
};