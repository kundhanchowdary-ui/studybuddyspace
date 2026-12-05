-- Comprehensive security hardening migration:
-- 1. Concurrent session tracking (max 5 active sessions FIFO per user)
-- 2. Security anomaly alerting (brute force, mass resets, privilege escalation, quarantined uploads)
-- 3. 90-day audit log retention cleanup RPC
-- 4. Tighten Supabase Storage RLS to eliminate anonymous bucket directory listing

CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  user_agent TEXT NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, token_hash)
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_active
  ON public.user_sessions (user_id, last_active_at DESC);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own active sessions" ON public.user_sessions;
CREATE POLICY "Users view own active sessions"
  ON public.user_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users revoke own sessions" ON public.user_sessions;
CREATE POLICY "Users revoke own sessions"
  ON public.user_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.register_user_session(
  p_user_id UUID,
  p_token_hash TEXT,
  p_ip_hash TEXT,
  p_user_agent TEXT DEFAULT 'unknown',
  p_max_concurrent INTEGER DEFAULT 5
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_sessions (user_id, token_hash, ip_hash, user_agent, last_active_at)
  VALUES (p_user_id, p_token_hash, p_ip_hash, COALESCE(LEFT(p_user_agent, 160), 'unknown'), now())
  ON CONFLICT (user_id, token_hash)
  DO UPDATE SET last_active_at = now(), ip_hash = EXCLUDED.ip_hash;

  -- Evict oldest sessions above concurrent limit (FIFO)
  DELETE FROM public.user_sessions
  WHERE id IN (
    SELECT id FROM public.user_sessions
    WHERE user_id = p_user_id
    ORDER BY last_active_at DESC
    OFFSET GREATEST(1, COALESCE(p_max_concurrent, 5))
  );
END;
$$;

REVOKE ALL ON FUNCTION public.register_user_session(UUID, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_user_session(UUID, TEXT, TEXT, TEXT, INTEGER) TO service_role;

-- Security alerts table (service_role only, RLS enabled)
CREATE TABLE IF NOT EXISTS public.security_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('medium', 'high', 'critical')),
  ip_hash TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  acknowledged BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_alerts_created
  ON public.security_alerts (created_at DESC);

ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.evaluate_security_alerts(
  p_event_type TEXT,
  p_ip_hash TEXT,
  p_user_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recent_count INTEGER := 0;
BEGIN
  IF p_event_type = 'auth_login_failed' THEN
    SELECT COUNT(*) INTO v_recent_count
    FROM public.security_events
    WHERE event_type = 'auth_login_failed'
      AND ip_hash = p_ip_hash
      AND created_at >= now() - INTERVAL '15 minutes';
    IF v_recent_count >= 10 THEN
      INSERT INTO public.security_alerts (alert_type, severity, ip_hash, user_id, details_json)
      VALUES (
        'brute_force_login_pattern',
        'high',
        p_ip_hash,
        p_user_id,
        jsonb_build_object('count_15m', v_recent_count)
      );
    END IF;
  ELSIF p_event_type = 'password_reset_requested' THEN
    SELECT COUNT(*) INTO v_recent_count
    FROM public.security_events
    WHERE event_type = 'password_reset_requested'
      AND ip_hash = p_ip_hash
      AND created_at >= now() - INTERVAL '10 minutes';
    IF v_recent_count >= 5 THEN
      INSERT INTO public.security_alerts (alert_type, severity, ip_hash, user_id, details_json)
      VALUES (
        'mass_password_reset_anomaly',
        'high',
        p_ip_hash,
        p_user_id,
        jsonb_build_object('count_10m', v_recent_count)
      );
    END IF;
  ELSIF p_event_type = 'rbac_denied' THEN
    INSERT INTO public.security_alerts (alert_type, severity, ip_hash, user_id, details_json)
    VALUES ('privilege_escalation_attempt', 'critical', p_ip_hash, p_user_id, '{}'::jsonb);
  ELSIF p_event_type = 'upload_quarantined' THEN
    INSERT INTO public.security_alerts (alert_type, severity, ip_hash, user_id, details_json)
    VALUES ('malicious_upload_quarantined', 'high', p_ip_hash, p_user_id, '{}'::jsonb);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_security_alerts(TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_security_alerts(TEXT, TEXT, UUID) TO service_role;

-- 90-day audit & session log retention cleanup RPC
CREATE OR REPLACE FUNCTION public.purge_expired_security_events(p_retention_days INTEGER DEFAULT 90)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  DELETE FROM public.security_events
  WHERE created_at < now() - make_interval(days => GREATEST(30, LEAST(365, COALESCE(p_retention_days, 90))));
  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  DELETE FROM public.rate_limit_buckets
  WHERE window_start < now() - INTERVAL '2 days';

  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_security_events(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_security_events(INTEGER) TO service_role;

-- Tighten Storage RLS so anonymous callers cannot query/list storage.objects directory
DROP POLICY IF EXISTS "Avatar images are publicly readable" ON storage.objects;
CREATE POLICY "Authenticated users list own avatar objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);
