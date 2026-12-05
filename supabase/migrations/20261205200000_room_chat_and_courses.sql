-- ============================================================================
-- Study Buddy — Classroom/Group Chat, Raise Hand, and Uploadable Courses
-- Tables: room_messages, courses, course_enrollments
-- Columns: study_room_members.hand_raised
-- ============================================================================

ALTER TABLE public.study_room_members
  ADD COLUMN IF NOT EXISTS hand_raised BOOLEAN NOT NULL DEFAULT false;

-- Allow members to update their own hand_raised flag
DROP POLICY IF EXISTS "Members update own room membership state" ON public.study_room_members;
CREATE POLICY "Members update own room membership state" ON public.study_room_members
  FOR UPDATE USING (auth.uid() = user_id);

-- 1. Classroom & Combined Study Group Chat Messages (Realtime, Room-Member Scoped)
CREATE TABLE IF NOT EXISTS public.room_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 1500),
  message_type TEXT NOT NULL DEFAULT 'chat' CHECK (message_type IN ('chat', 'question', 'announcement')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_room_messages_room_created ON public.room_messages(room_id, created_at ASC);
ALTER TABLE public.room_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members read room messages" ON public.room_messages;
CREATE POLICY "Members read room messages" ON public.room_messages
  FOR SELECT USING (public.is_room_member(room_id, auth.uid()));

DROP POLICY IF EXISTS "Members send room messages" ON public.room_messages;
CREATE POLICY "Members send room messages" ON public.room_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_room_member(room_id, auth.uid()));

DROP POLICY IF EXISTS "Authors or room admins delete messages" ON public.room_messages;
CREATE POLICY "Authors or room admins delete messages" ON public.room_messages
  FOR DELETE USING (
    auth.uid() = user_id OR public.is_room_admin(room_id, auth.uid())
  );

-- 2. Courses (Uploadable Courses with Modules, Lessons, Resources & Enrollment Progress)
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  description TEXT,
  subject TEXT NOT NULL DEFAULT 'General',
  class_level TEXT,
  stream_or_course TEXT,
  difficulty TEXT NOT NULL DEFAULT 'Beginner' CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_courses_published ON public.courses(is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_courses_creator ON public.courses(created_by);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published courses or own courses are readable" ON public.courses;
CREATE POLICY "Published courses or own courses are readable" ON public.courses
  FOR SELECT USING (is_published = true OR auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users create courses" ON public.courses;
CREATE POLICY "Authenticated users create courses" ON public.courses
  FOR INSERT WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Creators update own courses" ON public.courses;
CREATE POLICY "Creators update own courses" ON public.courses
  FOR UPDATE USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Creators delete own courses" ON public.courses;
CREATE POLICY "Creators delete own courses" ON public.courses
  FOR DELETE USING (auth.uid() = created_by);

-- 3. Course Enrollment & Lesson Completion Progress
CREATE TABLE IF NOT EXISTS public.course_enrollments (
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  completed_lesson_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_user ON public.course_enrollments(user_id);
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own course enrollments" ON public.course_enrollments;
CREATE POLICY "Users manage own course enrollments" ON public.course_enrollments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Enable Supabase Realtime on room_messages, courses, and course_enrollments
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['room_messages', 'courses', 'course_enrollments']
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
