-- Track when company research was completed (powers dashboard chart + recent activity)
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS researched_at TIMESTAMPTZ;

-- Backfill existing researched jobs so chart shows historical data
UPDATE public.jobs
SET researched_at = found_at
WHERE company_research IS NOT NULL
  AND researched_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_jobs_user_researched
  ON public.jobs(user_id, researched_at DESC)
  WHERE researched_at IS NOT NULL;
