import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BOARDS,
  CLASSES,
  TARGET_EXAMS,
  TIMER_PRESETS,
  getClassCategory,
  getStreamsOrCoursesForClass,
  getSubjectTone,
  getSubjectsForCurriculum,
} from "@/config/study";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { usePomodoro } from "@/hooks/usePomodoro";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
  head: () => ({
    meta: [
      { title: "Set up your profile — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function Onboarding() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const { setPreset } = usePomodoro();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [dailyHours, setDailyHours] = useState(3);
  const [bio, setBio] = useState("");

  const [classLevel, setClassLevel] = useState("");
  const [streamOrCourse, setStreamOrCourse] = useState("");
  const [board, setBoard] = useState("");

  const [subjects, setSubjects] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [pomodoroPreset, setPomodoroPreset] = useState<"classic" | "deep" | "quick">("classic");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showLiveStatus, setShowLiveStatus] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
    if (profile?.onboarded) navigate({ to: "/dashboard" });
    if (profile && !name) setName(profile.display_name);
  }, [user, profile, loading, navigate, name]);

  const classCategory = getClassCategory(classLevel);
  const streamOrCourseOptions = getStreamsOrCoursesForClass(classLevel);
  const curriculumSubjects = getSubjectsForCurriculum(classLevel, streamOrCourse);
  const allSubjectChoices = Array.from(new Set([...curriculumSubjects, ...subjects]));

  const toggle = (s: string) =>
    setSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const addCustomSubject = () => {
    const clean = sanitizePlainText(customSubject, 60);
    if (!clean) return;
    if (!subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjects((prev) => [...prev, clean]);
    }
    setCustomSubject("");
  };

  const finish = async () => {
    if (!user) return;
    if (!name.trim() || !classLevel || !board || subjects.length === 0) {
      toast.error("Complete all required fields and pick at least one subject.");
      return;
    }
    if (streamOrCourseOptions.length > 0 && !streamOrCourse) {
      toast.error(
        classCategory === "senior" ? "Select your stream first." : "Select your college course.",
      );
      return;
    }
    setBusy(true);
    try {
      const { error: profErr } = await supabase
        .from("profiles")
        .update({
          display_name: sanitizePlainText(name, 60),
          bio: sanitizePlainText(bio, 240) || null,
          class_level: classLevel,
          board,
          stream_or_course: streamOrCourse || null,
          study_preferences: {
            targetExam: targetExam || "",
            dailyHours,
            pomodoroPreset,
            soundEnabled,
            showLiveStatus,
          },
          onboarded: true,
        })
        .eq("id", user.id);
      if (profErr) throw profErr;

      await supabase.from("user_subjects").delete().eq("user_id", user.id);
      const { error: subjErr } = await supabase.from("user_subjects").insert(
        subjects.map((s) => ({
          user_id: user.id,
          subject: s,
          current_chapter: chapter.trim() ? sanitizePlainText(chapter, 100) : null,
        })),
      );
      if (subjErr) throw subjErr;

      const matched = TIMER_PRESETS.find((p) => p.id === pomodoroPreset);
      if (matched) setPreset(matched.focusMinutes, matched.breakMinutes);

      await refreshProfile();
      toast.success("Workspace personalized & ready!");
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save onboarding");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      id="main-content"
      className="min-h-dvh flex items-center justify-center p-4 sm:p-6 bg-[var(--color-bg)]"
    >
      <div className="w-full max-w-xl hig-card-elevated p-5 sm:p-8 animate-fade-up">
        <div className="mb-6">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            Step {step} of 3
          </div>
          <h1 className="text-2xl font-bold mt-1">
            {step === 1 && "Tell us about you & your goals"}
            {step === 2 && "Class, stream & board"}
            {step === 3 && "Subjects & focus preferences"}
          </h1>
        </div>

        <div className="flex gap-1.5 mb-6" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                n <= step ? "bg-[var(--color-primary)]" : "bg-[var(--color-border)]"
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="onboard-name">Display name</Label>
              <Input
                id="onboard-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                className="mt-1.5 min-h-[44px]"
              />
            </div>

            <div>
              <Label htmlFor="onboard-exam">Target exam / goal (optional)</Label>
              <Select value={targetExam} onValueChange={setTargetExam}>
                <SelectTrigger id="onboard-exam" className="mt-1.5 min-h-[44px]">
                  <SelectValue placeholder="Pick your primary exam or goal" />
                </SelectTrigger>
                <SelectContent>
                  {TARGET_EXAMS.map((ex) => (
                    <SelectItem key={ex} value={ex}>
                      {ex}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="onboard-hours">Daily study target ({dailyHours}h / day)</Label>
              <div className="mt-1.5 flex items-center gap-3 min-h-[44px] px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]">
                <input
                  id="onboard-hours"
                  type="range"
                  min={1}
                  max={12}
                  value={dailyHours}
                  onChange={(e) => setDailyHours(Number(e.target.value))}
                  className="flex-1 accent-[var(--color-primary)]"
                />
                <span className="font-mono text-xs font-semibold w-8 text-right">
                  {dailyHours}h
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor="onboard-bio">Study focus note / bio (optional)</Label>
              <Textarea
                id="onboard-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={240}
                placeholder="e.g. Preparing for finals — focusing on Physics & DSA"
                className="mt-1.5 min-h-[72px] resize-none"
              />
            </div>

            <Button
              className="tap-spring w-full min-h-[44px] bg-[var(--color-primary)] text-white"
              onClick={() => (name.trim() ? setStep(2) : toast.error("Enter your name first"))}
            >
              Next
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="onboard-class">Class / Academic Year</Label>
              <Select
                value={classLevel}
                onValueChange={(val) => {
                  setClassLevel(val);
                  setStreamOrCourse("");
                  setSubjects([]);
                }}
              >
                <SelectTrigger id="onboard-class" className="mt-1.5 min-h-[44px]">
                  <SelectValue placeholder="Pick your class or year" />
                </SelectTrigger>
                <SelectContent>
                  {CLASSES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {streamOrCourseOptions.length > 0 && (
              <div>
                <Label htmlFor="onboard-stream">
                  {classCategory === "senior"
                    ? "Intermediate / 11th–12th Stream"
                    : "College Course / Branch"}
                </Label>
                <Select
                  value={streamOrCourse}
                  onValueChange={(val) => {
                    setStreamOrCourse(val);
                    setSubjects([]);
                  }}
                >
                  <SelectTrigger id="onboard-stream" className="mt-1.5 min-h-[44px]">
                    <SelectValue
                      placeholder={
                        classCategory === "senior"
                          ? "Pick your stream (MPC, BiPC, Commerce...)"
                          : "Pick your course (CSE, ECE, MBBS...)"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {streamOrCourseOptions.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="onboard-board">Board / University</Label>
              <Select value={board} onValueChange={setBoard}>
                <SelectTrigger id="onboard-board" className="mt-1.5 min-h-[44px]">
                  <SelectValue placeholder="Pick your board or university" />
                </SelectTrigger>
                <SelectContent>
                  {BOARDS.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                className="tap-spring flex-1 min-h-[44px] bg-[var(--color-primary)] text-white"
                onClick={() => {
                  if (!classLevel || !board) {
                    toast.error("Select class and board.");
                    return;
                  }
                  if (streamOrCourseOptions.length > 0 && !streamOrCourse) {
                    toast.error(
                      classCategory === "senior"
                        ? "Select your stream."
                        : "Select your college course.",
                    );
                    return;
                  }
                  setStep(3);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <Label>
                {streamOrCourse
                  ? `Subjects for ${streamOrCourse.split(" (")[0]}`
                  : `${classLevel || "Your"} Subjects`}
              </Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {allSubjectChoices.map((s) => {
                  const on = subjects.includes(s);
                  const tone = getSubjectTone(s);
                  return (
                    <button
                      type="button"
                      key={s}
                      onClick={() => toggle(s)}
                      aria-pressed={on}
                      className={`tap-spring px-3.5 min-h-[40px] rounded-full text-xs sm:text-sm font-medium border ${
                        on ? tone.badge : "bg-[var(--color-bg)] border-[var(--color-border)]"
                      }`}
                    >
                      {on ? `✓ ${s}` : s}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 mt-2.5">
                <Input
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomSubject();
                    }
                  }}
                  placeholder="Add custom subject or elective..."
                  maxLength={60}
                  className="min-h-[44px]"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addCustomSubject}
                  className="tap-spring min-h-[44px] shrink-0"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="onboard-chapter">Current chapter / topic (optional)</Label>
              <Input
                id="onboard-chapter"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                maxLength={100}
                className="mt-1.5 min-h-[44px]"
              />
            </div>

            <div className="pt-2 border-t border-[var(--color-border)] space-y-2.5">
              <Label>Preferred focus cadence</Label>
              <div className="flex flex-wrap gap-2">
                {TIMER_PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPomodoroPreset(p.id)}
                    className={`tap-spring px-3.5 min-h-[40px] rounded-full text-xs font-medium border ${
                      pomodoroPreset === p.id
                        ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                        : "bg-[var(--color-bg)] border-[var(--color-border)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[34px]">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--color-primary)]"
                />
                <span>Play gentle chime when focus sprint completes</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[34px]">
                <input
                  type="checkbox"
                  checked={showLiveStatus}
                  onChange={(e) => setShowLiveStatus(e.target.checked)}
                  className="w-4 h-4 accent-[var(--color-primary)]"
                />
                <span>Show my live chapter signals in Chapter Buddies</span>
              </label>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                disabled={busy}
                className="tap-spring flex-1 min-h-[44px] bg-[var(--color-primary)] text-white"
                onClick={finish}
              >
                {busy ? "Saving..." : "Start studying"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
