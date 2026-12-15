export const hasUserLiked = async (postId, userId) => {
  const result = await db.query(
    `SELECT 1
     FROM public.post_likes
     WHERE post_id = $1 AND user_id = $2`,
    [postId, userId]
  );
  return result.rowCount > 0;
};

// Like a post. Safe to call twice.
export const likePost = async (postId, userId) => {
  const post = await db.query(
    `SELECT 1
     FROM public.posts
     WHERE post_id = $1
       AND status = 'published'
       AND deleted_at IS NULL`,
    [postId]
  );
  if (post.rowCount === 0) throw httpError(404, "Post not found");

  await db.query(
    `INSERT INTO public.post_likes (user_id, post_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, post_id) DO NOTHING`,
    [userId, postId]
  );
};

// Remove a like. Safe to call when there is none.
export const unlikePost = async (postId, userId) => {
  await db.query(
    `DELETE FROM public.post_likes
     WHERE user_id = $1 AND post_id = $2`,
    [userId, postId]
  );
};
