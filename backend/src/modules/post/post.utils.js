import { httpError } from "../../utils/httpError.js";
import { isUuid, clean } from "../../utils/validators.js";
import { randomBytes } from "node:crypto";

/* ------------------------------------------------------------------ */
/* Slugs                                                               */
/* ------------------------------------------------------------------ */

export const slugify = (title) =>
  String(title)
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "") // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")                       // anything else becomes a hyphen
    .replace(/^-+|-+$/g, "")                           // trim hyphens from the ends
    .slice(0, 80)
    .replace(/-+$/g, "");                              // re-trim after slicing

// Takes a transaction client so the check and the insert share one transaction.
export const generateSlug = (title) => {
  const base = slugify(title) || "post";
  return `${base}-${randomBytes(3).toString("hex")}`;   // e.g. my-first-post-a3f9c2
};

/* ------------------------------------------------------------------ */
/* Content (TipTap JSON)                                               */
/* ------------------------------------------------------------------ */

const MAX_CONTENT_CHARS = 500_000;
const BLOCK_NODES = new Set(["paragraph", "heading", "codeBlock"]);

// Flattens a TipTap document into searchable plain text.
export const extractPlainText = (node) => {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  const parts = (node.content ?? []).map(extractPlainText);
  return parts.join(BLOCK_NODES.has(node.type) ? "" : "\n");
};

// Format check only: parse, confirm it's a TipTap doc, limit the size. Returns the doc object.
export const parseContent = (content) => {
  let doc = content;
  if (typeof content === "string") {            // FormData sends JSON as a string
    try { doc = JSON.parse(content); }
    catch { throw httpError(400, "Content must be valid JSON"); }
  }
  if (doc?.type !== "doc") throw httpError(400, "Invalid content");
  if (JSON.stringify(doc).length > MAX_CONTENT_CHARS) throw httpError(400, "Content is too large");
  return doc;
};

/* ------------------------------------------------------------------ */
/* Tags (hashtag style)                                                */
/* ------------------------------------------------------------------ */

const MAX_TAGS = 5;
const TAG_RE = /^[\p{L}\p{N}_]{1,50}$/u;         // letters, digits, underscore; no spaces

export const normalizeTagName = (name) =>
  String(name).trim().replace(/^#+/, "").toLowerCase();

// Accepts an array or a JSON string (FormData). Returns clean, unique names.
export const parseTags = (tags) => {
  if (tags === undefined || tags === null || tags === "") return [];
  if (typeof tags !== "string") return tags;
  try { return JSON.parse(tags); }
  catch { throw httpError(400, "Tags must be a JSON array"); }
};

export const validateTagNames = (tags) => {
  const list = parseTags(tags);
  if (!Array.isArray(list)) throw httpError(400, "Tags must be an array");

  const unique = [...new Set(list.map(normalizeTagName))];
  if (unique.length > MAX_TAGS) throw httpError(400, `At most ${MAX_TAGS} tags`);

  for (const name of unique) {
    if (!TAG_RE.test(name)) throw httpError(400, `Invalid tag: ${name}`);
  }
  return unique;
};

/* ------------------------------------------------------------------ */
/* Request validation                                                  */
/* ------------------------------------------------------------------ */

// Format-checks the request body and returns only the fields the service accepts.
// Throws httpError(400, ...) on the first problem.
export const validatePostFields = (body, { partial = false } = {}) => {
  const { title, category_id, content, cover_image_url, published, tags } = body ?? {};
  const sent = (value) => value !== undefined;
  const out = {};

  if (!partial || sent(title)) {
    const cleanTitle = clean(title);
    if (!cleanTitle || cleanTitle.length > 255) {
      throw httpError(400, "Title must be 1-255 characters");
    }
    out.title = cleanTitle;
  }

  if (!partial || sent(category_id)) {
    if (!isUuid(category_id)) throw httpError(400, "Category is required");
    out.categoryId = category_id;
  }

  if (!partial || sent(content)) out.content = parseContent(content);
  if (!partial || sent(tags)) out.tagNames = validateTagNames(tags);

  if (!partial) {
    out.coverImageUrl = clean(cover_image_url);
    out.publish = published === true || published === "true";
  } else if (sent(cover_image_url)) {
    out.coverImageUrl = clean(cover_image_url);   // "" means remove it, back to the default
  }
  // In partial mode, status is never changed here: use the publish and unpublish routes

  return out;
};
/* ------------------------------------------------------------------ */
/* Shared SQL fragment                                                 */
/* ------------------------------------------------------------------ */

// Fixed string written here, never built from user input, so it is safe to interpolate.
export const TAGS_SELECT = `
  COALESCE(
    (SELECT json_agg(t.name ORDER BY t.name)
     FROM public.post_tags pt
     JOIN public.tags t ON t.tag_id = pt.tag_id
     WHERE pt.post_id = p.post_id),
    '[]'::json
  ) AS tags`;