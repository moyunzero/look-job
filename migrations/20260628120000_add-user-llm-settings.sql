-- Per-user optional LLM override (BYOK)

CREATE TABLE IF NOT EXISTS public.user_llm_settings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  use_custom BOOLEAN NOT NULL DEFAULT FALSE,
  provider TEXT CHECK (
    provider IS NULL
    OR provider IN ('openrouter', 'agnes', 'openai')
  ),
  model TEXT,
  api_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS user_llm_settings_updated_at ON public.user_llm_settings;
CREATE TRIGGER user_llm_settings_updated_at
  BEFORE UPDATE ON public.user_llm_settings
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.user_llm_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_llm_settings_select_own ON public.user_llm_settings;
CREATE POLICY user_llm_settings_select_own ON public.user_llm_settings
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS user_llm_settings_insert_own ON public.user_llm_settings;
CREATE POLICY user_llm_settings_insert_own ON public.user_llm_settings
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS user_llm_settings_update_own ON public.user_llm_settings;
CREATE POLICY user_llm_settings_update_own ON public.user_llm_settings
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS user_llm_settings_delete_own ON public.user_llm_settings;
CREATE POLICY user_llm_settings_delete_own ON public.user_llm_settings
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
