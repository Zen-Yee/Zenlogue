import db from "../../config/pool.js";
import { httpError } from "../../utils/httpError.js";
import { DEFAULT_COVER_IMAGE_URL } from "./post.config.js";
import { replacePostTags } from "../tags/tag.service.js";
import { extractPlainText, generateSlug, TAGS_SELECT } from "./post.utils.js";

export const findPublishedPosts = async (limit, offset, categorySlug) => {
const query = `
  SELECT
    p.post_id,
    p.title,
    p.slug,
    LEFT(p.content_text, 200) AS excerpt,
    p.cover_image_url,
    p.published_at,
    p.updated_at,
    c.name AS category_name,
    c.slug AS category_slug,
    p.author_id,
    CASE WHEN u.deleted_at IS NULL
         THEN u.display_name
         ELSE 'Deleted user'
    END AS author_name,
    ${TAGS_SELECT},
    rc.like_count,
    rc.dislike_count
  FROM public.posts p
    JOIN public.users u ON u.user_id = p.author_id
    JOIN public.categories c ON c.category_id = p.category_id
    CROSS JOIN LATERAL (
      SELECT
        COUNT(*) FILTER (WHERE r.reaction_type = 'like')::int    AS like_count,
        COUNT(*) FILTER (WHERE r.reaction_type = 'dislike')::int AS dislike_count
      FROM public.post_reactions r
      WHERE r.post_id = p.post_id
    ) rc
  WHERE p.status = 'published'
    AND p.deleted_at IS NULL
    AND (
      $1::text IS NULL
      OR p.category_id = (
        SELECT category_id FROM public.categories
        WHERE slug = $1::text AND is_active
      )
    )
  ORDER BY p.published_at DESC, p.post_id DESC
  LIMIT $2
  OFFSET $3
`;

  const result = await db.query(query, [categorySlug, limit, offset]);
  return result.rows;
};

export const findPostById = async (postID) => {

  const query = `
      SELECT  
        p.post_id, 
        p.title, 
        p.slug,
        p.content,
        p.status,
        p.cover_image_url, 
        p.published_at, 
        p.updated_at,
        p.category_id,
        c.name AS category_name,
        c.slug AS category_slug,
        p.author_id, 
        ${TAGS_SELECT}
      FROM public.posts p
        LEFT JOIN public.categories c ON c.category_id = p.category_id
      WHERE p.post_id = $1
        AND p.deleted_at IS NULL
      `;

  const result = await db.query(query, [postID]);
  return result.rows[0] ?? null;
};

export const findPublishedPostBySlug = async (postSlug) => {

  const query = `
      SELECT  
        p.post_id, 
        p.title, 
        p.slug,
        p.content,
        p.cover_image_url, 
        p.published_at, 
        p.updated_at,
        c.name AS category_name,
        c.slug AS category_slug,
        p.author_id, 
        CASE WHEN u.deleted_at IS NULL
            THEN u.display_name
            ELSE 'Deleted user'
        END AS author_name,
        ${TAGS_SELECT},
        rc.like_count,
        rc.dislike_count
      FROM public.posts p
        JOIN public.users u ON u.user_id = p.author_id
        JOIN public.categories c ON c.category_id = p.category_id
        CROSS JOIN LATERAL (
          SELECT
            COUNT(*) FILTER (WHERE r.reaction_type = 'like')::int    AS like_count,
            COUNT(*) FILTER (WHERE r.reaction_type = 'dislike')::int AS dislike_count
            FROM public.post_reactions r
            WHERE r.post_id = p.post_id
          ) rc
      WHERE p.slug = $1
        AND p.status = 'published'
        AND p.deleted_at IS NULL
      `;

  const result = await db.query(query, [postSlug]);
  return result.rows[0] ?? null;
};

export const createPost = async (
  authorId,
  { title, content, categoryId, coverImageUrl, publish, tagNames }
) => {

  // Inputs were format-checked by the controller
  const json = JSON.stringify(content);
  const text = extractPlainText(content);       // always derived on the server
  const status = publish ? "published" : "draft";
  const cover = coverImageUrl || DEFAULT_COVER_IMAGE_URL;

  // ---- one transaction (retry once if two posts grab the same slug) ----
  let postId;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const client = await db.connect();
    try {
      await client.query("BEGIN");

      const cat = await client.query(
        `SELECT 1 FROM public.categories WHERE category_id = $1 AND is_active`,
        [categoryId]
      );
      if (cat.rowCount === 0) throw httpError(400, "Category not found");

      const slug = generateSlug(title);

      const inserted = await client.query(
        `INSERT INTO public.posts (
           author_id, category_id, title, slug,
           content, content_text,
           cover_image_url, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING post_id, slug`,
        [authorId, categoryId, title, slug, json, text, cover, status]
      );
      postId = inserted.rows[0].post_id;

      await replacePostTags(client, postId, tagNames);

      await client.query("COMMIT");
      break;
    } catch (err) {
      await client.query("ROLLBACK");
      const slugClash = err.code === "23505" && err.constraint === "posts_slug_unique_idx";
      if (slugClash && attempt === 1) continue;
      throw err;
    } finally {
      client.release();
    }
  }
  return findPostById(postId);
};

export const updatePost = async (
  postId,
  { title, categoryId, content, publish, tagNames, coverImageUrl }
) => {
  const sets = ["updated_at = NOW()"];
  const values = [];
  const add = (column, value) => {
    values.push(value);
    sets.push(`${column} = $${values.length}`);
  };

  // undefined means "not sent, leave it alone"
  if (title !== undefined) add("title", title);
  if (categoryId !== undefined) add("category_id", categoryId);
  if (content !== undefined) {
    add("content", JSON.stringify(content));
    add("content_text", extractPlainText(content));   // always derived on the server
  }
  if (coverImageUrl !== undefined) {
    add("cover_image_url", coverImageUrl || DEFAULT_COVER_IMAGE_URL);   // "" means remove it
  }
  if (publish !== undefined) {
    values.push(publish);
    sets.push(`status = CASE
    WHEN $${values.length}::boolean THEN 'published'
    WHEN status = 'published' THEN 'draft'
    ELSE status
  END`);
  }
  // Nothing was sent, so there is nothing to change
  if (sets.length === 1 && tagNames === undefined) return findPostById(postId);

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    if (categoryId !== undefined) {
      const cat = await client.query(
        `SELECT 1 FROM public.categories WHERE category_id = $1 AND is_active`,
        [categoryId]
      );
      if (cat.rowCount === 0) throw httpError(400, "Category not found");
    }

    values.push(postId);
    const result = await client.query(
      `UPDATE public.posts
       SET ${sets.join(", ")}
       WHERE post_id = $${values.length}
         AND deleted_at IS NULL`,
      values
    );
    if (result.rowCount === 0) throw httpError(404, "Post not found");

    if (tagNames !== undefined) await replacePostTags(client, postId, tagNames);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return findPostById(postId);
};
export const deletePost = async (postId) => {

  const query = `
    UPDATE public.posts 
      SET deleted_at = NOW()
      WHERE post_id = $1 AND deleted_at IS NULL
      RETURNING post_id;
  `;
  const result = await db.query(query, [postId]);
  if (result.rowCount === 0) throw httpError(404, "Post not found");
};

export const getTotalPosts = async (categorySlug = null) => {
  const slug = categorySlug?.trim() || null;

  const query = `
    SELECT COUNT(*) AS count
    FROM public.posts p
    WHERE p.status = 'published'
      AND p.deleted_at IS NULL
      AND (
        $1::text IS NULL
        OR p.category_id = (
          SELECT category_id FROM categories
          WHERE slug = $1::text AND is_active
        )
      )
  `;

  const result = await db.query(query, [slug]);
  return Number(result.rows[0].count);
};

export const getCategoriesList = async () => {
  const query = `
    SELECT
      c.category_id,
      c.name,
      c.slug
    FROM public.categories c
    WHERE c.is_active = TRUE
    ORDER BY c.name ASC
  `;
  const result = await db.query(query);
  return result.rows;
};

export const getPostbyText = async (searchText, limit, offset) => {
  // Escape % and _ so the user's text is matched literally
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;

  const query = `
    SELECT
      p.post_id,
      p.title,
      p.slug,
      LEFT(p.content_text, 200) AS excerpt,
      p.cover_image_url,
      p.published_at,
      p.updated_at,
      c.name AS category_name,
      c.slug AS category_slug,
      p.author_id,
      CASE WHEN u.deleted_at IS NULL
           THEN u.display_name
           ELSE 'Deleted user'
      END AS author_name,
      ${TAGS_SELECT}
      COUNT(*) OVER()::int AS total
    FROM public.posts p
      JOIN public.users u ON u.user_id = p.author_id
      JOIN public.categories c ON c.category_id = p.category_id
    WHERE p.status = 'published'
      AND p.deleted_at IS NULL
      AND (
          p.title ILIKE '%' || $1 || '%' 
          OR p.content_text ILIKE '%' || $1 || '%' 
          OR EXISTS (
          SELECT 1 FROM public.post_tags pt
          WHERE pt.post_id = p.post_id AND pt.tag ILIKE $1
        )
      )
    ORDER BY p.published_at DESC, p.post_id DESC
    LIMIT $2
    OFFSET $3
  `;

  const { rows } = await db.query(query, [pattern, limit, offset]);

  return {
    posts: rows.map(({ total, ...post }) => post),
    total: rows[0]?.total ?? 0,
  };
};

export const updatePublish = async (postId, publish) => {

  const result = await db.query(
    `UPDATE public.posts
     SET status = $2
     WHERE post_id = $1
       AND deleted_at IS NULL
     RETURNING post_id`,
    [postId, publish ? "published" : "draft"]
  );

  if (result.rowCount === 0) throw httpError(404, "Post not found");
  return findPostById(postId);
};

