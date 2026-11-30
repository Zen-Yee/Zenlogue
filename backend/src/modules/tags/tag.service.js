// Replaces all of a post's tags with the given names.
// Takes the caller's transaction client, so it commits or rolls back with the post.
// tagNames must already be validated by validateTagNames().
export const replacePostTags = async (client, postId, tagNames) => {
  await client.query("DELETE FROM public.post_tags WHERE post_id = $1", [postId]);
  if (tagNames.length === 0) return;

  // Create any tags that don't exist yet (existing ones are skipped)
  await client.query(
    `INSERT INTO public.tags (name)
     SELECT unnest($1::text[])
     ON CONFLICT (name) DO NOTHING`,
    [tagNames]
  );

  // Link the post to all of them
  await client.query(
    `INSERT INTO public.post_tags (post_id, tag_id)
     SELECT $1, tag_id FROM public.tags WHERE name = ANY($2::text[])`,
    [postId, tagNames]
  );
};