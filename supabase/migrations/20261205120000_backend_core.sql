-- ============================================================================
-- Study Buddy — Production Backend Core Migration
-- Covers: Indexes, RBAC, Server-Side Pricing, AI Usage Caps, Atomic Focus
-- Transactions, File Upload Allow-List, Distributed Rate Limiting,
-- Security Event Audit Log, Background Jobs Queue, Mobile Device Tokens.
-- ============================================================================

-- 1. Performance Indexes on Core Tables (No full table scans)
CREATE INDEX IF NOT EXISTS idx_user_subjects_user_id ON public.user_subjects(user_id);
CREATE INDEX IF NOT EXISTS idx_struggles_feed ON public.struggles(resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_struggles_subject ON public.struggles(subject, resolved);
CREATE INDEX IF NOT EXISTS idx_struggles_user_id ON public.struggles(user_id);
CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_completed ON public.focus_sessions(user_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON public.user_badges(user_id);

-- 2. RBAC on Profiles (Prevent self-escalation via client RLS)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student'
  CHECK (role IN ('student', 'moderator', 'admin'));

CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
      RAISE EXCEPTION 'Forbidden: role can only be modified by server admin';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- 3. Server-Side Pricing, Discounts & Subscriptions
CREATE TABLE IF NOT EXISTS public.pricing_plans (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_inr_paise INTEGER NOT NULL CHECK (price_inr_paise >= 0),
  price_usd_cents INTEGER NOT NULL CHECK (price_usd_cents >= 0),
  billing_period TEXT NOT NULL CHECK (billing_period IN ('free', 'monthly', 'yearly')),
  daily_ai_limit INTEGER NOT NULL DEFAULT 20,
  max_cloud_storage_mb INTEGER NOT NULL DEFAULT 50,
  features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Active pricing plans are public" ON public.pricing_plans;
CREATE POLICY "Active pricing plans are public" ON public.pricing_plans
  FOR SELECT USING (active = true);

INSERT INTO public.pricing_plans (code, name, price_inr_paise, price_usd_cents, billing_period, daily_ai_limit, max_cloud_storage_mb, features_json)
VALUES
  ('free', 'Free Workspace', 0, 0, 'free', 25, 50, '["Local PDF Editor & Snip-to-Solve","Pomodoro Focus & Streaks","Chapter Buddies","25 Server AI Hints/day"]'::jsonb),
  ('pro_monthly', 'Study Buddy Pro', 9900, 499, 'monthly', 300, 2048, '["Cloud PDF Sync (2 GB)","300 Server AI Hints/day","Unlimited Flashcard Decks","Priority Study Rooms"]'::jsonb)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.discount_codes (
  code TEXT PRIMARY KEY,
  percent_off INTEGER NOT NULL CHECK (percent_off BETWEEN 1 AND 100),
  max_redemptions INTEGER,
  redemptions INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
-- No public SELECT/WRITE policy: discount codes validated strictly server-side.

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL REFERENCES public.pricing_plans(code),
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'past_due', 'trialing')),
  amount_paid_minor INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  discount_code TEXT REFERENCES public.discount_codes(code),
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON public.subscriptions(user_id, status);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own subscriptions" ON public.subscriptions;
CREATE POLICY "Users view own subscriptions" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- 4. AI Usage Caps & Cost Tracking (Daily per user)
CREATE TABLE IF NOT EXISTS public.ai_usage_daily (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  request_count INTEGER NOT NULL DEFAULT 0,
  estimated_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_microusd INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
ALTER TABLE public.ai_usage_daily ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own AI usage" ON public.ai_usage_daily;
CREATE POLICY "Users view own AI usage" ON public.ai_usage_daily
  FOR SELECT USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.check_and_increment_ai_usage(
  p_user_id UUID,
  p_daily_limit INTEGER,
  p_tokens INTEGER DEFAULT 500,
  p_cost_microusd INTEGER DEFAULT 150
)
RETURNS TABLE(allowed BOOLEAN, used_today INTEGER, daily_limit INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_used INTEGER;
BEGIN
  INSERT INTO public.ai_usage_daily (user_id, usage_date, request_count, estimated_tokens, estimated_cost_microusd)
  VALUES (p_user_id, CURRENT_DATE, 0, 0, 0)
  ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT request_count INTO v_used
  FROM public.ai_usage_daily
  WHERE user_id = p_user_id AND usage_date = CURRENT_DATE
  FOR UPDATE;

  IF v_used >= p_daily_limit THEN
    RETURN QUERY SELECT false, v_used, p_daily_limit;
    RETURN;
  END IF;

  UPDATE public.ai_usage_daily
  SET
    request_count = request_count + 1,
    estimated_tokens = estimated_tokens + GREATEST(0, p_tokens),
    estimated_cost_microusd = estimated_cost_microusd + GREATEST(0, p_cost_microusd),
    updated_at = now()
  WHERE user_id = p_user_id AND usage_date = CURRENT_DATE
  RETURNING request_count INTO v_used;

  RETURN QUERY SELECT true, v_used, p_daily_limit;
END;
$$;

-- 5. Atomic Focus Session + XP/Streak Transaction
CREATE OR REPLACE FUNCTION public.record_focus_session(
  p_user_id UUID,
  p_subject TEXT,
  p_chapter TEXT,
  p_duration_minutes INTEGER
)
RETURNS TABLE(session_id UUID, xp_earned INTEGER, new_xp INTEGER, new_level INTEGER, new_streak INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_xp_earned INTEGER := GREATEST(1, LEAST(240, p_duration_minutes)) * 2;
  v_session_id UUID;
  v_last_date DATE;
  v_streak INTEGER;
  v_longest INTEGER;
  v_total_xp INTEGER;
  v_new_level INTEGER;
  v_today DATE := CURRENT_DATE;
BEGIN
  INSERT INTO public.focus_sessions (user_id, subject, chapter, duration_minutes, xp_earned)
  VALUES (p_user_id, NULLIF(trim(p_subject), ''), NULLIF(trim(p_chapter), ''), GREATEST(1, LEAST(240, p_duration_minutes)), v_xp_earned)
  RETURNING id INTO v_session_id;

  SELECT last_study_date, current_streak, longest_streak, xp
  INTO v_last_date, v_streak, v_longest, v_total_xp
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF v_last_date IS NULL OR v_last_date < v_today - 1 THEN
    v_streak := 1;
  ELSIF v_last_date = v_today - 1 THEN
    v_streak := COALESCE(v_streak, 0) + 1;
  ELSE
    v_streak := GREATEST(1, COALESCE(v_streak, 1));
  END IF;

  v_longest := GREATEST(COALESCE(v_longest, 0), v_streak);
  v_total_xp := COALESCE(v_total_xp, 0) + v_xp_earned;
  v_new_level := GREATEST(1, FLOOR(v_total_xp / 100) + 1);

  UPDATE public.profiles
  SET
    xp = v_total_xp,
    level = v_new_level,
    current_streak = v_streak,
    longest_streak = v_longest,
    last_study_date = v_today,
    total_focus_minutes = COALESCE(total_focus_minutes, 0) + GREATEST(1, LEAST(240, p_duration_minutes)),
    updated_at = now()
  WHERE id = p_user_id;

  RETURN QUERY SELECT v_session_id, v_xp_earned, v_total_xp, v_new_level, v_streak;
END;
$$;

-- 6. File Uploads Allow-List & Metadata
CREATE TABLE IF NOT EXISTS public.uploaded_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 26214400),
  storage_path TEXT NOT NULL UNIQUE,
  scan_status TEXT NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending', 'clean', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_user ON public.uploaded_files(user_id, created_at DESC);
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own uploaded files" ON public.uploaded_files;
CREATE POLICY "Users manage own uploaded files" ON public.uploaded_files
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 7. Distributed Rate Limiting Buckets (Server-only)
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_reset_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_bucket_key TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE(allowed BOOLEAN, remaining INTEGER, retry_after_seconds INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_count INTEGER;
  v_reset TIMESTAMPTZ;
BEGIN
  INSERT INTO public.rate_limit_buckets (bucket_key, count, window_reset_at)
  VALUES (p_bucket_key, 1, v_now + make_interval(secs => p_window_seconds))
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    count = CASE
      WHEN rate_limit_buckets.window_reset_at <= v_now THEN 1
      ELSE rate_limit_buckets.count + 1
    END,
    window_reset_at = CASE
      WHEN rate_limit_buckets.window_reset_at <= v_now THEN v_now + make_interval(secs => p_window_seconds)
      ELSE rate_limit_buckets.window_reset_at
    END
  RETURNING rate_limit_buckets.count, rate_limit_buckets.window_reset_at
  INTO v_count, v_reset;

  IF v_count > p_limit THEN
    RETURN QUERY SELECT false, 0, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset - v_now)))::INTEGER);
  ELSE
    RETURN QUERY SELECT true, GREATEST(0, p_limit - v_count), 0;
  END IF;
END;
$$;

-- 8. Security Event Audit Log (Server-only)
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  ip_hash TEXT,
  request_id TEXT,
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON public.security_events(created_at DESC);
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- 9. Background Job Queue with Exponential Backoff & Dead Letter Queue
CREATE TABLE IF NOT EXISTS public.background_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'dead_letter')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  next_run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_background_jobs_due ON public.background_jobs(status, next_run_at);
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;

-- 10. Mobile Backend: Push Tokens & App Version Enforcement
CREATE TABLE IF NOT EXISTS public.device_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  token TEXT NOT NULL,
  app_version TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, token)
);
CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON public.device_tokens(user_id);
ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own device tokens" ON public.device_tokens;
CREATE POLICY "Users manage own device tokens" ON public.device_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.app_config (
  platform TEXT PRIMARY KEY CHECK (platform IN ('ios', 'android', 'web')),
  min_version TEXT NOT NULL DEFAULT '1.0.0',
  latest_version TEXT NOT NULL DEFAULT '1.0.0',
  force_update BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "App config readable by everyone" ON public.app_config;
CREATE POLICY "App config readable by everyone" ON public.app_config
  FOR SELECT USING (true);

INSERT INTO public.app_config (platform, min_version, latest_version, force_update)
VALUES
  ('web', '1.0.0', '1.0.0', false),
  ('ios', '1.0.0', '1.0.0', false),
  ('android', '1.0.0', '1.0.0', false)
ON CONFLICT (platform) DO NOTHING;
