-- Fix privilege escalation, IDOR, and cross-room tampering vulnerabilities identified
-- by cloudflare/security-audit-skill review.

-- 1. Lock sensitive profile columns against direct PostgREST tampering
-- (award_focus_xp SECURITY DEFINER trigger owned by postgres bypasses current_user check safely)
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'student';
      NEW.xp := 0;
      NEW.level := 1;
      NEW.current_streak := 0;
      NEW.longest_streak := 0;
      NEW.total_focus_minutes := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.role := OLD.role;
      NEW.xp := OLD.xp;
      NEW.level := OLD.level;
      NEW.current_streak := OLD.current_streak;
      NEW.longest_streak := OLD.longest_streak;
      NEW.total_focus_minutes := OLD.total_focus_minutes;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_columns();

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Lock study_room_members role against self-escalation and require invite code for joins
CREATE OR REPLACE FUNCTION public.guard_room_member_role_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NOT is_room_admin(OLD.room_id, auth.uid()) THEN
      NEW.role := OLD.role;
      NEW.room_id := OLD.room_id;
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_room_member_role ON public.study_room_members;
CREATE TRIGGER trg_guard_room_member_role
  BEFORE UPDATE ON public.study_room_members
  FOR EACH ROW EXECUTE FUNCTION public.guard_room_member_role_update();

-- Prevent direct UUID-guessing self-join; members join via join_room_by_code() SECURITY DEFINER RPC
DROP POLICY IF EXISTS "Admins add or self join member" ON public.study_room_members;
CREATE POLICY "Admins or creators add members"
  ON public.study_room_members FOR INSERT
  TO authenticated
  WITH CHECK (
    is_room_admin(room_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.study_rooms r
      WHERE r.id = room_id AND r.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins update member roles" ON public.study_room_members;
CREATE POLICY "Admins update member roles"
  ON public.study_room_members FOR UPDATE
  TO authenticated
  USING (is_room_admin(room_id, auth.uid()))
  WITH CHECK (is_room_admin(room_id, auth.uid()));

DROP POLICY IF EXISTS "Members update own room membership state" ON public.study_room_members;
CREATE POLICY "Members update own room membership state"
  ON public.study_room_members FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Prevent cross-room poll vote injection
DROP POLICY IF EXISTS "Members cast own poll vote" ON public.room_poll_votes;
CREATE POLICY "Members cast own poll vote"
  ON public.room_poll_votes FOR ALL
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.room_polls p
      WHERE p.id = poll_id AND is_room_member(p.room_id, auth.uid())
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.room_polls p
      WHERE p.id = poll_id AND is_room_member(p.room_id, auth.uid())
    )
  );

-- 4. Explicit WITH CHECK on courses/struggles/study_rooms updates to stop ownership reassignment
DROP POLICY IF EXISTS "Creators update own courses" ON public.courses;
CREATE POLICY "Creators update own courses"
  ON public.courses FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users update own struggles" ON public.struggles;
CREATE POLICY "Users update own struggles"
  ON public.struggles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins update rooms" ON public.study_rooms;
CREATE POLICY "Admins update rooms"
  ON public.study_rooms FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid() OR is_room_admin(id, auth.uid()))
  WITH CHECK (created_by = auth.uid() OR is_room_admin(id, auth.uid()));

-- 5. Contact / Grievance / Privacy intake table (write via server POST /api/contact only)
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('support', 'privacy', 'grievance', 'dmca', 'billing')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash TEXT NOT NULL,
  request_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;
