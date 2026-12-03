export const getUserReaction = async (postId, userId) => {

    const result = await db.query(
        `SELECT reaction_type
    FROM public.post_reactions 
    WHERE post_id =  $1 AND user_id = $2
    `,
        [postId, userId]
    );

    return result.rows[0]?.reaction_type ?? null;
};

export const setUserReaction = async (postId, userId, reactionType) => {

    const result = await db.query(
        `INSERT INTO public.post_reactions (user_id, post_id, reaction_type)
     SELECT $1, p.post_id, $3
     FROM public.posts p
     WHERE p.post_id = $2
       AND p.status = 'published'
       AND p.deleted_at IS NULL
     ON CONFLICT (user_id, post_id)
     DO UPDATE SET reaction_type = EXCLUDED.reaction_type
     RETURNING reaction_type,
    `,
        [userId, postId, reactionType]
    );
    if (result.rowCount === 0) throw httpError(404, "Post not found");
    return result.rows[0]?.reaction_type ?? null;
};

