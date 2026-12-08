import * as commentService from "./comment.service.js";
import { httpError } from "../../utils/httpError.js";
import { isUuid, clean } from "../../utils/validators.js";

export const displayComments = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isUuid(id)) return next(httpError(404, "Post not found"));

        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

        // Define cursor
        const cursorTime = clean(req.query.cursorTime);
        const cursorId = clean(req.query.cursorId);
        let cursor = null;
        if (cursorTime || cursorId) {
            if (!isUuid(cursorId) || Number.isNaN(Date.parse(cursorTime))) {
                return next(httpError(400, "Invalid cursor"));
            }
            cursor = { createdAt: cursorTime, commentId: cursorId };
        }

        const { comments, hasMore } = await commentService.getCommentsByPost(id, cursor, limit);

        const last = comments.at(-1);  // negative means count from end

        res.status(200).json({
            success: true,
            hasMore,
            data: comments,
            nextCursor: hasMore && last
                ? { createdAt: last.created_at, commentId: last.comment_id }
                : null,
        });
    } catch (err) {
        next(err);
    }
};

export const addComment = async (req, res, next) => {
    try {

        const { id } = req.params;
        if (!isUuid(id)) return next(httpError(404, "Post not found"));

        const content = clean(req.body.content);
        if (!content) return next(httpError(400, "Comment cannot be empty"));
        if (content.length > 2000) {
            return next(httpError(400, "Comment must be 2000 characters or fewer"));
        }

        const comment = await commentService.createComment(req.user.userId, id, content);

        res.status(201).json({ success: true, data: comment });
    } catch (err) {
        next(err);
    }
};

export const updateComment = async (req, res, next) => {
    try {

        const content = clean(req.body.content);
        if (!content) return next(httpError(400, "Comment cannot be empty"));
        if (content.length > 2000) {
            return next(httpError(400, "Comment must be 2000 characters or fewer"));
        }

        const comment = await commentService.updateComment(req.comment.comment_id, content);

        res.status(200).json({ success: true, data: comment });
    } catch (err) {
        next(err);
    }
};

export const deleteComment = async (req, res, next) => {
    try {        
        
        const { commentId } = req.params;
        if (!isUuid(commentId)) return next(httpError(404, "Comment not found"));

       await commentService.deleteComment(commentId, req.user);

        res.status(200).json({ success: true, data: "Comment removed" });
    } catch (err) {
        next(err);
    }
};