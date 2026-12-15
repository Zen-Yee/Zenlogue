-- Migration: 007_create_post_likes
-- Created: 2026-10-12
-- Depends on: 001_create_users, 003_create_posts

CREATE TABLE post_likes (
  user_id    UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  post_id    UUID        NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)          -- one like per user per post
);

-- Counting likes on a post
CREATE INDEX post_likes_post_id_idx ON post_likes (post_id);