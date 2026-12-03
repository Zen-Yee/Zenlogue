import express from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import * as reactionController from "./reaction.controller.js";

// mergeParams lets the handlers read :id from the parent path
const router = express.Router({ mergeParams: true });

router.get("/",authMiddleware, reactionController.getMyReaction);
router.post("/",authMiddleware, reactionController.setReaction);
// router.delete("/",authMiddleware, reactionController.removeReaction);

export default router;