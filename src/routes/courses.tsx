import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CLASSES, SUBJECTS, getSubjectTone, getSubjectsForCurriculum } from "@/config/study";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { runPuterChat } from "@/lib/ai";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/courses")({
  component: CoursesPage,
  head: () => ({
    meta: [
      { title: "Courses & Uploads — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type CourseModule = {
  id: string;
  title: string;
  durationMin: number;
  resourceUrl?: string;
  notes: string;
};

type CourseRow = {
  id: string;
  created_by: string;
  title: string;
  description: string | null;
  subject: string;
  class_level: string | null;
  stream_or_course: string | null;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  modules_json: CourseModule[];
  is_published: boolean;
  created_at: string;
};

type Enrollment = {
  course_id: string;
  completed_lesson_ids: string[];
  progress_pct: number;
};

function isSafeHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function CoursesPage() {
  const { user, profile } = useAuth();
  const [mode, setMode] = useState<"browse" | "upload">("browse");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrollments, setEnrollments] = useState<Record<string, Enrollment>>({});
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [aiLessonNote, setAiLessonNote] = useState<string>("");
  const [aiBusy, setAiBusy] = useState(false);

  // Course Upload Form
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cSubject, setCSubject] = useState<string>(SUBJECTS[0]);
  const [cClass, setCClass] = useState<string>(profile?.class_level || CLASSES[0]);
  const [cDiff, setCDiff] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [draftModules, setDraftModules] = useState<CourseModule[]>([
    {
      id: "m1",
      title: "Module 1 — Core Foundations",
      durationMin: 20,
      resourceUrl: "",
      notes: "Overview of key definitions and intuitive examples.",
    },
  ]);
  const [uploading, setUploading] = useState(false);

  const subjectChoices = useMemo(() => {
    const base = profile?.class_level
      ? getSubjectsForCurriculum(profile.class_level, profile.stream_or_course)
      : [...SUBJECTS];
    return Array.from(new Set([...base, ...SUBJECTS]));
  }, [profile?.class_level, profile?.stream_or_course]);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("courses")
        .select("*")
        .order("created_at", { ascending: false });
      const list = ((data || []) as unknown as CourseRow[]).map((c) => ({
        ...c,
        modules_json: Array.isArray(c.modules_json) ? c.modules_json : [],
      }));
      setCourses(list);
      setActiveCourseId((prev) =>
        prev && list.some((c) => c.id === prev) ? prev : (list[0]?.id ?? null),
      );

      if (user) {
        const { data: enr } = await supabase
          .from("course_enrollments")
          .select("course_id, completed_lesson_ids, progress_pct")
          .eq("user_id", user.id);
        const map: Record<string, Enrollment> = {};
        for (const row of enr || []) {
          map[row.course_id] = {
            course_id: row.course_id,
            completed_lesson_ids: Array.isArray(row.completed_lesson_ids)
              ? (row.completed_lesson_ids as string[])
              : [],
            progress_pct: row.progress_pct || 0,
          };
        }
        setEnrollments(map);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchCourses();
    const ch = supabase
      .channel("courses-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "courses" },
        () => void fetchCourses(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [fetchCourses]);

  const filtered = useMemo(() => {
    if (!query.trim()) return courses;
    const q = query.toLowerCase();
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        (c.class_level || "").toLowerCase().includes(q),
    );
  }, [courses, query]);

  const active = courses.find((c) => c.id === activeCourseId) || null;
  const activeEnr = active ? enrollments[active.id] : undefined;

  const toggleLessonComplete = async (course: CourseRow, lessonId: string) => {
    if (!user) return;
    const currentIds = enrollments[course.id]?.completed_lesson_ids || [];
    const nextIds = currentIds.includes(lessonId)
      ? currentIds.filter((id) => id !== lessonId)
      : [...currentIds, lessonId];
    const total = Math.max(1, course.modules_json.length);
    const pct = Math.min(100, Math.round((nextIds.length / total) * 100));

    setEnrollments((prev) => ({
      ...prev,
      [course.id]: { course_id: course.id, completed_lesson_ids: nextIds, progress_pct: pct },
    }));

    const { error } = await supabase.from("course_enrollments").upsert(
      {
        course_id: course.id,
        user_id: user.id,
        completed_lesson_ids: nextIds,
        progress_pct: pct,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "course_id,user_id" },
    );
    if (error) toast.error(error.message);
  };

  const uploadCourse = async () => {
    if (!user) return;
    const cleanTitle = sanitizePlainText(cTitle, 140);
    if (cleanTitle.length < 2) {
      toast.error("Enter a course title.");
      return;
    }
    const sanitizedModules = draftModules
      .filter((m) => m.title.trim())
      .map((m) => ({
        id: m.id,
        title: sanitizePlainText(m.title, 120),
        durationMin: Math.max(5, Math.min(240, Number(m.durationMin) || 15)),
        resourceUrl: m.resourceUrl && isSafeHttpUrl(m.resourceUrl) ? m.resourceUrl.trim() : "",
        notes: sanitizePlainText(m.notes, 1500),
      }));

    if (sanitizedModules.length === 0) {
      toast.error("Add at least one course module.");
      return;
    }

    setUploading(true);
    try {
      const { data, error } = await supabase
        .from("courses")
        .insert({
          created_by: user.id,
          title: cleanTitle,
          description: sanitizePlainText(cDesc, 400) || null,
          subject: cSubject,
          class_level: cClass || null,
          stream_or_course: profile?.stream_or_course || null,
          difficulty: cDiff,
          modules_json: sanitizedModules,
          is_published: true,
        })
        .select("id")
        .single();
      if (error) throw error;

      setCTitle("");
      setCDesc("");
      setDraftModules([
        {
          id: crypto.randomUUID(),
          title: "Module 1 — Introduction",
          durationMin: 20,
          resourceUrl: "",
          notes: "",
        },
      ]);
      await fetchCourses();
      if (data?.id) setActiveCourseId(data.id);
      setMode("browse");
      toast.success("Course published!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to upload course");
    } finally {
      setUploading(false);
    }
  };

  const deleteCourse = async (courseId: string) => {
    if (!window.confirm("Delete this uploaded course permanently?")) return;
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) toast.error(error.message);
    else {
      toast.success("Course deleted.");
      await fetchCourses();
    }
  };

  const askAiAboutCourse = async (course: CourseRow, mod: CourseModule) => {
    setAiBusy(true);
    try {
      const res = await runPuterChat(
        "summarize",
        course.subject,
        `Course: ${course.title}\nModule: ${mod.title}\nNotes: ${mod.notes}`,
        "Explain this lesson clearly for a student with 3 key takeaways and 2 quick self-test questions.",
      );
      setAiLessonNote(res);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI tutor unavailable");
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Courses
            <GraduationCap className="w-6 h-6 text-[var(--color-primary)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Upload structured courses, attach lecture links & notes, and track module completion.
          </p>
        </div>
        <LiquidTabs
          ariaLabel="Courses section"
          value={mode}
          onChange={setMode}
          options={[
            { id: "browse", label: `Explore (${courses.length})` },
            { id: "upload", label: "Upload Course" },
          ]}
        />
      </div>

      {mode === "upload" ? (
        <div className="max-w-3xl hig-card-elevated p-5 sm:p-7 space-y-5 animate-fade-up">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Upload className="w-5 h-5 text-[var(--color-primary)]" /> Publish a New Course
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label htmlFor="course-title">Course title</Label>
              <Input
                id="course-title"
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="e.g. Complete Data Structures in Python"
                maxLength={140}
                className="mt-1 min-h-[44px]"
              />
            </div>

            <div>
              <Label htmlFor="course-subj">Subject</Label>
              <select
                id="course-subj"
                value={cSubject}
                onChange={(e) => setCSubject(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
              >
                {subjectChoices.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="course-class">Target Class / Year</Label>
              <select
                id="course-class"
                value={cClass}
                onChange={(e) => setCClass(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="course-diff">Difficulty</Label>
              <select
                id="course-diff"
                value={cDiff}
                onChange={(e) => setCDiff(e.target.value as CourseRow["difficulty"])}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="course-desc">Overview / Syllabus summary</Label>
              <Textarea
                id="course-desc"
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                maxLength={400}
                className="mt-1 min-h-[72px] resize-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
            <div className="flex items-center justify-between">
              <Label>Modules & Lessons ({draftModules.length})</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setDraftModules((prev) => [
                    ...prev,
                    {
                      id: crypto.randomUUID(),
                      title: `Module ${prev.length + 1}`,
                      durationMin: 20,
                      resourceUrl: "",
                      notes: "",
                    },
                  ])
                }
                className="tap-spring min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Module
              </Button>
            </div>

            {draftModules.map((mod, idx) => (
              <div
                key={mod.id}
                className="p-4 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-[var(--color-primary)]">
                    Lesson {idx + 1}
                  </span>
                  {draftModules.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftModules((prev) => prev.filter((item) => item.id !== mod.id))
                      }
                      aria-label="Remove module"
                      className="text-[var(--color-danger)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid sm:grid-cols-[1fr_110px] gap-2.5">
                  <Input
                    value={mod.title}
                    onChange={(e) =>
                      setDraftModules((prev) =>
                        prev.map((m) => (m.id === mod.id ? { ...m, title: e.target.value } : m)),
                      )
                    }
                    placeholder="Module title..."
                    className="min-h-[42px] bg-[var(--color-surface)]"
                  />
                  <Input
                    type="number"
                    min={5}
                    max={240}
                    value={mod.durationMin}
                    onChange={(e) =>
                      setDraftModules((prev) =>
                        prev.map((m) =>
                          m.id === mod.id ? { ...m, durationMin: Number(e.target.value) } : m,
                        ),
                      )
                    }
                    aria-label="Minutes"
                    className="min-h-[42px] bg-[var(--color-surface)]"
                  />
                </div>
                <Input
                  value={mod.resourceUrl || ""}
                  onChange={(e) =>
                    setDraftModules((prev) =>
                      prev.map((m) =>
                        m.id === mod.id ? { ...m, resourceUrl: e.target.value } : m,
                      ),
                    )
                  }
                  placeholder="Video / slides / PDF URL (https://...)"
                  className="min-h-[42px] bg-[var(--color-surface)]"
                />
                <Textarea
                  value={mod.notes}
                  onChange={(e) =>
                    setDraftModules((prev) =>
                      prev.map((m) => (m.id === mod.id ? { ...m, notes: e.target.value } : m)),
                    )
                  }
                  placeholder="Lesson notes, formulas, or practice exercises..."
                  className="min-h-[68px] bg-[var(--color-surface)] resize-none"
                />
              </div>
            ))}
          </div>

          <Button
            disabled={uploading}
            onClick={uploadCourse}
            className="tap-spring w-full min-h-[46px] bg-[var(--color-primary)] text-white font-semibold"
          >
            <Upload className="w-4 h-4 mr-2" />
            {uploading ? "Publishing..." : "Publish Course"}
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[310px_1fr] gap-5 sm:gap-6 items-start">
          {/* Course List */}
          <aside className="space-y-3 animate-fade-up stagger-1">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className="pl-9 min-h-[44px]"
              />
            </div>

            <div className="hig-card p-3 space-y-2">
              {loading ? (
                <div className="h-24 rounded-lg bg-[var(--color-bg)] animate-pulse" />
              ) : filtered.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    No courses uploaded yet. Publish the first course!
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setMode("upload")}>
                    Upload Course
                  </Button>
                </div>
              ) : (
                filtered.map((c) => {
                  const selected = c.id === active?.id;
                  const pct = enrollments[c.id]?.progress_pct ?? 0;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setActiveCourseId(c.id);
                        setAiLessonNote("");
                      }}
                      className={`tap-spring w-full text-left p-3 rounded-xl border transition-colors ${
                        selected
                          ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                          : "bg-[var(--color-bg)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40"
                      }`}
                    >
                      <div className="text-sm font-semibold truncate">{c.title}</div>
                      <div
                        className={`text-[11px] flex items-center justify-between mt-1 ${
                          selected ? "text-white/85" : "text-[var(--color-text-secondary)]"
                        }`}
                      >
                        <span className="truncate">
                          {c.subject} · {c.modules_json.length} lessons
                        </span>
                        <span className="font-mono font-semibold">{pct}%</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Course Reader */}
          {active ? (
            <div className="space-y-4 animate-fade-up stagger-2">
              <div className="studio-3d-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${getSubjectTone(active.subject).badge}`}
                      >
                        {active.subject}
                      </span>
                      {active.class_level && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)]">
                          {active.class_level}
                        </span>
                      )}
                      <span className="text-xs font-mono text-[var(--color-text-secondary)]">
                        {active.difficulty}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold mt-2">{active.title}</h2>
                    {active.description && (
                      <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                        {active.description}
                      </p>
                    )}
                  </div>
                  {active.created_by === user?.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void deleteCourse(active.id)}
                      className="tap-spring min-h-[40px] text-[var(--color-danger)] border-[var(--color-danger)]/30"
                    >
                      <Trash2 className="w-4 h-4 mr-1" /> Delete
                    </Button>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">Course Completion</span>
                    <span className="font-mono font-bold text-[var(--color-primary)]">
                      {activeEnr?.progress_pct ?? 0}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden">
                    <div
                      className="h-full xp-bar-fill transition-all duration-500 rounded-full"
                      style={{ width: `${activeEnr?.progress_pct ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {active.modules_json.map((mod, idx) => {
                  const done = (activeEnr?.completed_lesson_ids || []).includes(mod.id);
                  return (
                    <article key={mod.id} className="hig-card p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => void toggleLessonComplete(active, mod.id)}
                            aria-label={done ? "Mark lesson incomplete" : "Mark lesson complete"}
                            className={`tap-spring w-10 h-10 rounded-lg border grid place-items-center shrink-0 ${
                              done
                                ? "bg-[var(--color-success)] text-white border-[var(--color-success)]"
                                : "bg-[var(--color-bg)] border-[var(--color-border)]"
                            }`}
                          >
                            <CheckCircle2 className="w-5 h-5" />
                          </button>
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono text-[var(--color-text-secondary)]">
                              Module {idx + 1} · {mod.durationMin}m
                            </div>
                            <h3 className="text-base font-semibold">{mod.title}</h3>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={aiBusy}
                          onClick={() => void askAiAboutCourse(active, mod)}
                          className="tap-spring min-h-[38px] border-[var(--accent-ai)]/30"
                        >
                          <Sparkles className="w-3.5 h-3.5 mr-1 text-[var(--accent-ai)]" />
                          AI Explain
                        </Button>
                      </div>

                      {mod.notes && (
                        <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                          {mod.notes}
                        </p>
                      )}

                      {mod.resourceUrl && isSafeHttpUrl(mod.resourceUrl) && (
                        <a
                          href={mod.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open lecture / resource
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>

              {aiLessonNote && (
                <div className="hig-card-elevated p-5 space-y-2 border-[var(--accent-ai)]/30 animate-fade-up">
                  <div className="text-xs font-semibold text-[var(--accent-ai)] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Puter.js Lesson Breakdown
                  </div>
                  <div className="text-sm whitespace-pre-wrap text-[var(--color-text-primary)]">
                    {aiLessonNote}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hig-card p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-[var(--color-primary)] mx-auto" />
              <h2 className="text-base font-semibold">No courses selected</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Upload a course or pick one from the list to begin learning.
              </p>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
