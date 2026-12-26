-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query
-- Creates a separate waiting room table so live `articles` stay untouched until approval.

CREATE TABLE IF NOT EXISTS public.article_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'National',
  summary TEXT,
  content TEXT NOT NULL,
  image_url TEXT,
  read_time TEXT DEFAULT '3 min read',
  source_url TEXT UNIQUE NOT NULL,
  source_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_article_drafts_status_created
  ON public.article_drafts (status, created_at DESC);

ALTER TABLE public.article_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow app access to article_drafts" ON public.article_drafts;

CREATE POLICY "Allow app access to article_drafts"
  ON public.article_drafts
  FOR ALL
  USING (true)
  WITH CHECK (true);
