import db from "../../config/pool.js";
import { httpError } from "../../utils/httpError.js";
import { DEFAULT_COVER_IMAGE_URL } from "./post.config.js";
import { replacePostTags } from "../tag/tag.service.js";
import { extractPlainText, generateSlug } from "./post.utils.js";

export const findPublishedPosts = async (limit, offset, categorySlug) => {
  const query = `
    SELECT 
      p.post_id, 
      p.title, 
      LEFT(p.content_text, 200) AS excerpt,
      p.cover_image_url, 
      p.published_at, 
      p.updated_at，
      c.name AS category_name,
      c.slug AS category_slug,
      p.author_id, 
      CASE WHEN u.deleted_at IS NULL
           THEN u.display_name
           ELSE 'Deleted user'
      END AS author_name
      COALESCE(
        (SELECT json_agg(t.name ORDER BY t.name)
         FROM public.post_tags pt
         JOIN public.tags t ON t.tag_id = pt.tag_id
         WHERE pt.post_id = p.post_id),
        '[]'::json
      ) AS tags
    FROM public.posts p
      JOIN public.users u ON u.user_id = p.author_id
      LEFT JOIN public.categories c ON c.category_id = p.category_id
    WHERE p.status = 'published'
      AND p.deleted_at IS NULL
      AND (
        $1::text IS NULL
        OR p.category_id = (
          SELECT category_id FROM categories
          WHERE slug = $1::text AND is_active
        )
      )
    ORDER BY p.published_at DESC
    LIMIT $2
    OFFSET $3
  `;

  const result = await db.query(query, [categorySlug, limit, offset]);
  return result.rows;

};

export const findPostByID = async (postID) => {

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
        u.display_name
      FROM public.posts p
        JOIN public.users u ON u.user_id = p.author_id
        LEFT JOIN public.categories c ON c.category_id = p.category_id
      WHERE p.post_id = $1
        AND p.deleted_at IS NULL
      `;

  const result = await db.query(query, [postID]);

  return result.rows[0];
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
        END AS author_name
        COALESCE(
          (SELECT json_agg(t.name ORDER BY t.name)
          FROM public.post_tags pt
          JOIN public.tags t ON t.tag_id = pt.tag_id
          WHERE pt.post_id = p.post_id),
          '[]'::json
      ) AS tags
      FROM public.posts p
        JOIN public.users u ON u.user_id = p.author_id
        LEFT JOIN public.categories c ON c.category_id = p.category_id
      WHERE p.slug = $1
        AND p.status = 'published'
        AND p.deleted_at IS NULL
      `;

  const result = await db.query(query, [postSlug]);

  return result.rows[0];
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
         RETURNING post_id`,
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

export const updatePost = async (postId, post_title, post_content, userId) => {

  const query = `
    UPDATE public.posts 
      SET title = $1, content = $2
      WHERE post_id = $3 AND author_id = $4
      RETURNING *;
  `;

  const result = await db.query(query, [post_title, post_content, postId, userId]);
  return result.rows[0];
};

export const deletePost = async (postId) => {

  const query = `
    UPDATE public.posts 
      SET deleted_at = NOW()
      WHERE post_id = $3 AND deleted_at IS NULL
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