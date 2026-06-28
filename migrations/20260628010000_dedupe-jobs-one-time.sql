-- One-time cleanup: remove duplicate jobs per user (same title + company).
-- Keeps the row with highest match_score, then most recent found_at.
-- Safe to re-run: only deletes rows where rn > 1.

WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, lower(trim(title)), lower(trim(company))
      ORDER BY match_score DESC NULLS LAST, found_at DESC
    ) AS rn
  FROM public.jobs
)
DELETE FROM public.jobs
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
