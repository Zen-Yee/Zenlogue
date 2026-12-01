import express from "express";
import * as postController from "./post.controller.js";
import * as postService from "./post.service.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";
import { requireOwnership } from "../../middleware/ownership.middleware.js";

const router = express.Router();

// Loads the post by :id and allows only the user who wrote it.
// On success the post is available to the controller as req.post.
const requirePostOwner = requireOwnership(postService.findPostById, {
  ownerField: "author_id",
  attachAs: "post",
});

// Public (fixed paths must stay above /:slug)
router.get("/", postController.listPosts);
// router.get("/search", postController.searchPosts);        // later
router.get("/categories", postController.getCategories);

//placeholder for post category search
//router.get("/categories", postController.getCategories);

// Author or admin, and only for their own posts
router.get("/:id/edit", authMiddleware, requireRole("author"), requirePostOwner, postController.getPostById);

// Public
router.get("/:slug", postController.getPostBySlug);

// Author or admin
router.post("/", authMiddleware, requireRole("author"), postController.createPost);

// Author or admin, and only for their own posts
router.patch("/:id", authMiddleware, requireRole("author"), requirePostOwner, postController.updatePost);
router.delete("/:id", authMiddleware, requireRole("author"), requirePostOwner, postController.deletePost);

// Add after you decide how drafts get published:
// router.patch("/:id/publish",   authMiddleware, requireRole("author"), requirePostOwner, postController.publishPost);
// router.patch("/:id/unpublish", authMiddleware, requireRole("author"), requirePostOwner, postController.unpublishPost);

export default router;