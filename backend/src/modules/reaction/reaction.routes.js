import express from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import * as reactionController from "./reaction.controller.js";

const router = express.Router({ mergeParams: true });

router.get("/",authMiddleware, reactionController.getLikeStatus);
router.post("/",authMiddleware, reactionController.like);
router.delete("/",authMiddleware, reactionController.unlike);

export default router;