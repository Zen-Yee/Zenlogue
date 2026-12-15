import * as reactionService from "./reaction.service.js";
import { httpError } from "../../utils/httpError.js";
import { isUuid } from "../../utils/validators.js";

export const getLikeStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) return next(httpError(404, "Not found"));

    const liked = await reactionService.hasUserLiked(id, req.user.userId);
    res.status(200).json({ success: true, data: { liked } });
  } catch (err) {
    next(err);
  }
};

export const like = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) return next(httpError(404, "Not found"));

    await reactionService.likePost(id, req.user.userId);
    res.status(200).json({ success: true, data: { liked: true } });
  } catch (err) {
    next(err);
  }
};

export const unlike = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) return next(httpError(404, "Not found"));

    await reactionService.unlikePost(id, req.user.userId);
    res.status(200).json({ success: true, data: { liked: false } });
  } catch (err) {
    next(err);
  }
};