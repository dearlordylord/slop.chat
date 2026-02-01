CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create GIN index for full-text search
CREATE INDEX IF NOT EXISTS posts_fulltext_idx ON posts
USING GIN (to_tsvector('english', title || ' ' || content || ' ' || array_to_string(tags, ' ')));

-- Create index for tag filtering
CREATE INDEX IF NOT EXISTS posts_tags_idx ON posts USING GIN (tags);

-- Create index for date sorting
CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts (created_at DESC);
