-- ============================================================================
-- Study Buddy — Additive Columns, Classroom Polls & Realtime Publication
-- Works seamlessly on top of the live study_rooms, study_room_members,
-- room_resources, room_works, room_work_progress, room_attendance, and
-- code_notebooks schema.
-- ============================================================================

ALTER TABLE public.study_rooms
  ADD COLUMN IF NOT EXISTS pinned_notice TEXT;

ALTER TABLE public.code_notebooks
  ADD COLUMN IF NOT EXISTS subject TEXT NOT NULL DEFAULT 'Computer Science';

-- Ensure creator is always added as admin in study_room_members
CREATE OR REPLACE FUNCTION public.handle_study_room_created()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.study_room_members (room_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'admin')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_study_room_created ON public.study_rooms;
CREATE TRIGGER trg_study_room_created
  AFTER INSERT ON public.study_rooms
  FOR EACH ROW EXECUTE FUNCTION public.handle_study_room_created();

-- Classroom Polls & Comprehension Checks (Teachmint / Zoom style)
CREATE TABLE IF NOT EXISTS public.room_polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question TEXT NOT NULL CHECK (char_length(trim(question)) BETWEEN 2 AND 240),
  options_json JSONB NOT NULL DEFAULT '["Present & Ready", "Reviewing Notes", "Stuck — need help"]'::jsonb,
  is_open BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_room_polls_room ON public.room_polls(room_id, created_at DESC);
ALTER TABLE public.room_polls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view room polls" ON public.room_polls;
CREATE POLICY "Members view room polls" ON public.room_polls
  FOR SELECT USING (public.is_room_member(room_id, auth.uid()));

DROP POLICY IF EXISTS "Admins manage room polls" ON public.room_polls;
CREATE POLICY "Admins manage room polls" ON public.room_polls
  FOR ALL USING (public.is_room_admin(room_id, auth.uid()))
  WITH CHECK (auth.uid() = created_by AND public.is_room_admin(room_id, auth.uid()));

CREATE TABLE IF NOT EXISTS public.room_poll_votes (
  poll_id UUID NOT NULL REFERENCES public.room_polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL CHECK (option_index >= 0 AND option_index < 10),
  voted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);
ALTER TABLE public.room_poll_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view poll votes" ON public.room_poll_votes;
CREATE POLICY "Members view poll votes" ON public.room_poll_votes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.room_polls p
      WHERE p.id = poll_id AND public.is_room_member(p.room_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Members cast own poll vote" ON public.room_poll_votes;
CREATE POLICY "Members cast own poll vote" ON public.room_poll_votes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Ensure Supabase Realtime is active across all room & code tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'study_rooms',
    'study_room_members',
    'room_resources',
    'room_works',
    'room_work_progress',
    'room_attendance',
    'room_polls',
    'room_poll_votes',
    'code_notebooks'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END
$$;
