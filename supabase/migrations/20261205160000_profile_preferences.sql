-- ============================================================================
-- Add personalized study settings columns to public.profiles
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS stream_or_course TEXT,
  ADD COLUMN IF NOT EXISTS study_preferences JSONB NOT NULL DEFAULT '{
    "targetExam": "",
    "dailyHours": 3,
    "pomodoroPreset": "classic",
    "soundEnabled": true,
    "showLiveStatus": true
  }'::jsonb;
