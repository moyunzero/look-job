-- Per-job tailored resume timestamp and application tracking
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS tailored_resume_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS applied_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_jobs_user_applied
  ON public.jobs(user_id, applied_at DESC)
  WHERE applied_at IS NOT NULL;
