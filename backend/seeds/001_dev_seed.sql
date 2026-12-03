-- seeds/001_dev_seed.sql
-- Development data only. Run after all migrations:
--   psql "$DATABASE_URL" -f seeds/001_dev_seed.sql

BEGIN;

-- ------------------------------------------------------------------
-- Users (passwords are hashed with pgcrypto's bcrypt, which the
-- Node bcrypt package can verify)
-- ------------------------------------------------------------------
INSERT INTO users (email, username, password_hash, display_name, role)
VALUES
  ('reader@example.com', 'reader_demo', crypt('Reader123!', gen_salt('bf', 10)), 'Reader Demo', 'user'),
  ('author@example.com', 'author_demo', crypt('Author123!', gen_salt('bf', 10)), 'Author Demo', 'author'),
  ('admin@example.com',  'admin_demo',  crypt('Admin123!',  gen_salt('bf', 10)), 'Admin Demo',  'admin')
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------------
-- Categories
-- ------------------------------------------------------------------
INSERT INTO categories (name, slug)
VALUES
  ('Web Development', 'web-development'),
  ('Food',            'food'),
  ('Exercise',        'exercise')
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------------
-- Posts
-- content (TipTap JSON) and content_text are built from the same
-- heading and body, so they always match.
-- ------------------------------------------------------------------
INSERT INTO posts (
  author_id, category_id, title, slug,
  content, content_text,
  cover_image_url, status, published_at
)
SELECT
  u.user_id,
  c.category_id,
  s.title,
  s.slug,
  jsonb_build_object(
    'type', 'doc',
    'content', jsonb_build_array(
      jsonb_build_object(
        'type', 'heading',
        'attrs', jsonb_build_object('level', 2),
        'content', jsonb_build_array(
          jsonb_build_object('type', 'text', 'text', s.heading)
        )
      ),
      jsonb_build_object(
        'type', 'paragraph',
        'content', jsonb_build_array(
          jsonb_build_object('type', 'text', 'text', s.body)
        )
      )
    )
  ),
  s.heading || E'\n' || s.body,
  'https://nfanpsvguulrqlbujdjb.supabase.co/storage/v1/object/public/post-images/pawel-czerwinski-UIsNdetPKfE-unsplash.jpg',   -- keep in sync with DEFAULT_COVER_IMAGE_URL
  s.status,
  s.published_at
FROM (
  VALUES
    ('author@example.com', 'web-development',
     'Getting Started with React Hooks',
     'getting-started-with-react-hooks-a1b2c3',
     'Why hooks?',
     'Hooks let you use state and other React features without writing a class. Start with useState and useEffect, then build your own custom hooks as patterns repeat.',
     'published', '2026-11-25 09:00+08'::timestamptz),

    ('author@example.com', 'food',
     'A Simple Weeknight Pasta',
     'a-simple-weeknight-pasta-d4e5f6',
     'Dinner in twenty minutes',
     'Boil the pasta, toast some garlic in olive oil, and toss everything with a splash of pasta water. It is quick, cheap and hard to get wrong.',
     'published', '2026-11-27 18:30+08'::timestamptz),

    ('admin@example.com', 'exercise',
     'My Morning Run Routine',
     'my-morning-run-routine-789abc',
     'Starting small',
     'I began with ten minutes around the block and added a little each week. Consistency mattered far more than speed.',
     'published', '2026-11-29 07:15+08'::timestamptz),

    ('author@example.com', 'web-development',
     'Notes on Tailwind CSS',
     'notes-on-tailwind-css-def012',
     'Work in progress',
     'Collecting thoughts on utility-first styling before turning them into a full post.',
     'draft', NULL::timestamptz)
) AS s(author_email, category_slug, title, slug, heading, body, status, published_at)
JOIN users      u ON u.email = s.author_email
JOIN categories c ON c.slug  = s.category_slug
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------
-- Tags
-- ------------------------------------------------------------------
INSERT INTO post_tags (post_id, tag)
SELECT p.post_id, t.tag
FROM (
  VALUES
    ('getting-started-with-react-hooks-a1b2c3', 'react'),
    ('getting-started-with-react-hooks-a1b2c3', 'hooks'),
    ('getting-started-with-react-hooks-a1b2c3', 'javascript'),
    ('a-simple-weeknight-pasta-d4e5f6',         'pasta'),
    ('a-simple-weeknight-pasta-d4e5f6',         'dinner'),
    ('my-morning-run-routine-789abc',           'running'),
    ('my-morning-run-routine-789abc',           'health'),
    ('notes-on-tailwind-css-def012',            'css'),
    ('notes-on-tailwind-css-def012',            'tailwind')
) AS t(slug, tag)
JOIN posts p ON p.slug = t.slug
ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------------
-- Reactions (one per user per post; none on the draft, since the app
-- doesn't allow reacting to unpublished posts)
-- ------------------------------------------------------------------
INSERT INTO post_reactions (user_id, post_id, reaction_type)
SELECT u.user_id, p.post_id, r.reaction_type
FROM (
  VALUES
    ('reader@example.com', 'getting-started-with-react-hooks-a1b2c3', 'like'),
    ('author@example.com', 'getting-started-with-react-hooks-a1b2c3', 'like'),
    ('admin@example.com',  'getting-started-with-react-hooks-a1b2c3', 'like'),
    ('reader@example.com', 'a-simple-weeknight-pasta-d4e5f6',         'like'),
    ('admin@example.com',  'a-simple-weeknight-pasta-d4e5f6',         'dislike')
    -- "My Morning Run Routine" is left without reactions to test zero counts
) AS r(email, slug, reaction_type)
JOIN users u ON u.email = r.email
JOIN posts p ON p.slug  = r.slug
ON CONFLICT (user_id, post_id) DO NOTHING;

-- ------------------------------------------------------------------
-- Comments (comments has no unique key, so NOT EXISTS keeps re-runs
-- from inserting duplicates)
-- ------------------------------------------------------------------
INSERT INTO comments (post_id, user_id, content, created_at)
SELECT p.post_id, u.user_id, c.content, c.created_at
FROM (
  VALUES
    ('getting-started-with-react-hooks-a1b2c3', 'reader@example.com',
     'Great intro! The useEffect part finally clicked for me.',
     '2026-11-25 10:15+08'::timestamptz),
    ('getting-started-with-react-hooks-a1b2c3', 'author@example.com',
     'Glad it helped. I will cover custom hooks in a follow-up.',
     '2026-11-25 11:02+08'::timestamptz),
    ('a-simple-weeknight-pasta-d4e5f6', 'reader@example.com',
     'Made this tonight and it took about twenty minutes.',
     '2026-11-28 19:40+08'::timestamptz),
    ('a-simple-weeknight-pasta-d4e5f6', 'admin@example.com',
     'A pinch of chili flakes works well too.',
     '2026-11-28 20:05+08'::timestamptz),
    ('my-morning-run-routine-789abc', 'reader@example.com',
     'Starting small is the right advice.',
     '2026-11-29 09:30+08'::timestamptz)
) AS c(slug, email, content, created_at)
JOIN posts p ON p.slug  = c.slug
JOIN users u ON u.email = c.email
WHERE NOT EXISTS (
  SELECT 1 FROM comments x
  WHERE x.post_id = p.post_id
    AND x.user_id = u.user_id
    AND x.content = c.content
);

-- ------------------------------------------------------------------
-- Optional: 12 extra comments on one post, for testing pagination.
-- Delete this block if you don't need it.
-- ------------------------------------------------------------------
INSERT INTO comments (post_id, user_id, content, created_at)
SELECT p.post_id,
       u.user_id,
       'Pagination test comment ' || n,
       '2026-11-26 12:00+08'::timestamptz + make_interval(mins => n)
FROM generate_series(1, 12) AS n, posts p, users u
WHERE p.slug  = 'getting-started-with-react-hooks-a1b2c3'
  AND u.email = 'reader@example.com'
  AND NOT EXISTS (
    SELECT 1 FROM comments x
    WHERE x.post_id = p.post_id
      AND x.content = 'Pagination test comment ' || n
  );

COMMIT;