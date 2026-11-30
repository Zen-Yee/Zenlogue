import express from "express";
import * as postController from "./post.controller.js";
import * as postService from "./post.service.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { requireOwnership } from "../../middleware/ownership.middleware.js";

const router = express.Router();

// Loads the post by :id, then allows only its author (or an admin).
// On success the post is available to the controller as req.post.
const requirePostOwner = requireOwnership(postService.findPostById, {
  ownerField: "author_id",
  attachAs: "post",
});

// Public
router.get("/", postController.listPosts);
router.get("/search", postController.searchPosts);

//placeholder for post category search
// router.get("/categories", postController.getCategories);

// Owner (or admin) only
router.get("/:id/edit", authMiddleware, requirePostOwner, postController.getPostById);

// Public, must stay after /search so "search" isn't read as a slug
router.get("/:slug", postController.getPostBySlug);

// Logged-in users
router.post("/", authMiddleware, postController.createPost);

// Owner (or admin) only
router.patch("/:id", authMiddleware, requirePostOwner, postController.updatePost);
router.delete("/:id", authMiddleware, requirePostOwner, postController.deletePost);

export default router;