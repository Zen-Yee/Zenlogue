import * as reactionService from "./reaction.service.js";
import { httpError } from "../../utils/httpError.js";
import { isUuid, clean } from "../../utils/validators.js";

const REACTIONS = ["like", "dislike"];

export const getMyReaction = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isUuid(id)) return next(httpError(404, "Not found"));
        const userReaction = await reactionService.getUserReaction(id, req.user.userId);

        res.status(200).json({
            success: true,
            data: { my_reaction: userReaction },
        });
    } catch (err) {
        next(err);
    }
};

export const setReaction = async (req, res, next) => {
    try {
        const { id } = req.params;
        const reactionType = clean(req.body.reaction);
        if (!isUuid(id)) return next(httpError(404, "Not found"));

        if (!REACTIONS.includes(reactionType)) {
            return next(httpError(400, "Reaction must be 'like' or 'dislike'"));
        }
        const newReaction = await reactionService.setUserReaction(req.user.userId, id, reactionType);

        res.status(200).json({
            success: true,
            data: { my_reaction: newReaction },
        });
    } catch (err) {
        next(err);
    }
};

export const removeReaction = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isUuid(id)) return next(httpError(404, "Not found"));

        await reactionService.removeUserReaction(req.user.userId, id);

        res.status(200).json({
            success: true,
            data: "Reaction removed",
        });
    } catch (err) {
        next(err);
    }
};