-- Add provider column to support multi-source job discovery.
-- 'provider' records the external origin (e.g. 'adzuna', 'remoteok').
-- 'source' remains 'search' | 'url' (how the job entered the system).

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS provider TEXT;

-- Backfill historical rows (all previous jobs came from Adzuna via search).
-- Safe to run multiple times.
UPDATE public.jobs
SET provider = 'adzuna'
WHERE provider IS NULL;

-- Optional: add a loose index if we later filter by provider frequently.
-- CREATE INDEX IF NOT EXISTS idx_jobs_provider ON public.jobs (provider) WHERE provider IS NOT NULL;
