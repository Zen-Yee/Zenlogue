import db from "../../config/pool.js";

export const getCommentsByPost = async (postId, cursor, limit = 10) => {

  const query =
    `SELECT
       c.comment_id,
       c.content,
       c.created_at,
       c.updated_at,
       c.user_id,
       CASE WHEN u.deleted_at IS NULL
            THEN u.display_name
            ELSE 'Deleted user'
       END AS author_name,
       u.avatar_url
     FROM public.comments c
       JOIN public.users u ON u.user_id = c.user_id
     WHERE c.post_id = $1
       AND ($2::timestamptz IS NULL OR (c.created_at, c.comment_id) < ($2::timestamptz, $3::uuid))
     ORDER BY c.created_at DESC, c.comment_id DESC
     LIMIT $4`;

  const result = await db.query(query, [postId, cursor?.createdAt ?? null, cursor?.commentId ?? null, limit + 1]);

  const hasMore = result.rows.length > limit;
  const comments = result.rows.slice(0, limit);

  return { comments, hasMore };
};


export const createComment = async (userId, postId, content) => {

  const query =
    `INSERT INTO public.comments (post_id, user_id, content)
      SELECT p.post_id, $2, $3
      FROM public.posts p
      WHERE p.post_id = $1
       AND p.status = 'published'
       AND p.deleted_at IS NULL
      RETURNING comment_id, post_id, user_id, content, created_at, updated_at`;

  const result = await db.query(query, [postId, userId, content]);

  if (result.rowCount === 0) throw httpError(404, "Post not found");

  return result.rows[0];
};

export const findCommentById = async (commentId) => {

  const query = `
    SELECT * FROM public.comments 
     WHERE comment_id = $1`;

  const result = await db.query(query, [commentId]);
  return result.rows[0] ?? null
};

export const updateComment = async (commentId, content) => {

  const query = `
    UPDATE public.comments 
      SET content = $1
    WHERE comment_id = $2
     RETURNING comment_id, post_id, user_id, content, created_at, updated_at`;

  const result = await db.query(query, [content, commentId]);

  if (result.rowCount === 0) throw httpError(404, "Comment not found");

  return result.rows[0];
};

export const deleteComment = async (commentId, user) => {
  const result = await db.query(
    `DELETE FROM public.comments c
     USING public.posts p
     WHERE c.comment_id = $1
       AND p.post_id = c.post_id
       AND (c.user_id = $2 OR p.author_id = $2 OR $3::text = 'admin')
     RETURNING c.comment_id`,
    [commentId, user.userId, user.role]
  );
  if (result.rowCount === 0) throw httpError(404, "Comment not found");
};