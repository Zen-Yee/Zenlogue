import express from "express";
import * as commentController from "./comment.controller.js";
import * as commentService from "./comment.service.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireOwnership } from "../../middleware/ownership.middleware.js";

const requireCommentOwner = requireOwnership(commentService.findCommentById, {
  ownerField: "user_id",
  attachAs: "comment",
  paramName: "commentId",
});

// Mounted at /api/posts/:id/comments
const postCommentRouter = express.Router({ mergeParams: true });
postCommentRouter.get("/", commentController.displayComments);
postCommentRouter.post("/", authMiddleware, commentController.addComment);

// Mounted at /api/comments
const commentRouter = express.Router();
commentRouter.patch("/:commentId", authMiddleware, requireCommentOwner, commentController.updateComment);
commentRouter.delete("/:commentId", authMiddleware, commentController.deleteComment);

export { postCommentRouter, commentRouter };