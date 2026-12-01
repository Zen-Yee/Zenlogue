// Replaces all of a post's tags with the given names.
// Takes the caller's transaction client, so it commits or rolls back with the post.
// tagNames must already be validated by validateTagNames().
export const replacePostTags = async (client, postId, tagNames) => {
  await client.query("DELETE FROM public.post_tags WHERE post_id = $1", [postId]);
  if (tagNames.length === 0) return;

  await client.query(
    `INSERT INTO public.post_tags (post_id, tag)
     SELECT $1, unnest($2::text[])`,
    [postId, tagNames]
  );
};