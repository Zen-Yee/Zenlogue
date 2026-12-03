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

COMMIT;