import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SUBJECTS, getSubjectTone, getSubjectsForCurriculum } from "@/config/study";
import { useAuth } from "@/lib/auth";
import { usePomodoro } from "@/hooks/usePomodoro";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/planner")({
  component: PlannerPage,
  head: () => ({
    meta: [
      { title: "Study Schedule Planner — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const SLOTS = ["Morning", "Afternoon", "Evening", "Night"] as const;
type DayName = (typeof DAYS)[number];
type TimeSlot = (typeof SLOTS)[number];

type StudyBlock = {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  durationMinutes: number;
  dayOfWeek?: DayName;
  timeSlot?: TimeSlot;
  done: boolean;
};

const STORAGE_KEY = "sb_planner_blocks_v1";

function getTodayShort(): DayName {
  const idx = new Date().getDay(); // 0=Sun..6=Sat
  const map: Record<number, DayName> = {
    0: "Sun",
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
  };
  return map[idx] || "Mon";
}

function PlannerPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { startWithTopic } = usePomodoro();

  const subjectChoices = profile?.class_level
    ? getSubjectsForCurriculum(profile.class_level, profile.stream_or_course)
    : [...SUBJECTS];

  const [blocks, setBlocks] = useState<StudyBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [subject, setSubject] = useState<string>(subjectChoices[0] || SUBJECTS[0]);
  const [chapter, setChapter] = useState("");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(25);
  const [dayOfWeek, setDayOfWeek] = useState<DayName>(getTodayShort());
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("Evening");

  useEffect(() => {
    idbGet<StudyBlock[]>(STORAGE_KEY).then((saved) => {
      if (saved) setBlocks(saved);
      setLoading(false);
    });
  }, []);

  const save = async (next: StudyBlock[]) => {
    setBlocks(next);
    await idbSet(STORAGE_KEY, next);
  };

  const addBlock = async () => {
    if (!title.trim()) {
      toast.error("Enter a study task first.");
      return;
    }
    const b: StudyBlock = {
      id: crypto.randomUUID(),
      subject,
      chapter: sanitizePlainText(chapter, 120) || "General",
      title: sanitizePlainText(title, 160),
      durationMinutes: Math.min(240, Math.max(5, Number(duration) || 25)),
      dayOfWeek,
      timeSlot,
      done: false,
    };
    await save([b, ...blocks]);
    setChapter("");
    setTitle("");
    toast.success(`Scheduled for ${dayOfWeek} (${timeSlot})!`);
  };

  const toggleDone = async (id: string) => {
    await save(blocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b)));
  };

  const moveBlockDay = async (id: string, nextDay: DayName) => {
    await save(blocks.map((b) => (b.id === id ? { ...b, dayOfWeek: nextDay } : b)));
  };

  const removeBlock = async (id: string) => {
    await save(blocks.filter((b) => b.id !== id));
  };

  const launchSprint = (b: StudyBlock) => {
    startWithTopic(b.subject, b.chapter, b.durationMinutes);
    navigate({ to: "/focus" });
  };

  const today = getTodayShort();

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Study Planner{" "}
            <Calendar className="w-6 h-6 text-[var(--accent-streak)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Organize your week in a calendar grid and launch Focus Sprints in one tap.
          </p>
        </div>
        <LiquidTabs
          ariaLabel="Planner view mode"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { id: "calendar", label: "Calendar Grid" },
            { id: "list", label: "List View" },
          ]}
        />
      </div>

      <div className="grid lg:grid-cols-[340px_1fr] xl:grid-cols-[370px_1fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        {/* Left: Add Study Block Form */}
        <div className="hig-card-elevated p-4 sm:p-5 space-y-3.5 animate-fade-up stagger-1">
          <h2 className="text-base font-semibold">Schedule study block</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div>
              <Label htmlFor="plan-subj">Subject</Label>
              <select
                id="plan-subj"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
              >
                {Array.from(new Set([...subjectChoices, ...SUBJECTS])).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="plan-chap">Chapter</Label>
              <Input
                id="plan-chap"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g. Electrostatics"
                maxLength={120}
                className="mt-1 min-h-[44px]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <Label htmlFor="plan-goal">Task</Label>
              <Input
                id="plan-goal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Solve 20 PYQs"
                maxLength={160}
                className="mt-1 min-h-[44px]"
              />
            </div>
            <div>
              <Label htmlFor="plan-day">Day</Label>
              <select
                id="plan-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value as DayName)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d === today ? `${d} (Today)` : d}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="plan-slot">Slot</Label>
                <select
                  id="plan-slot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-sm"
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="plan-mins">Minutes</Label>
                <Input
                  id="plan-mins"
                  type="number"
                  min={5}
                  max={240}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="mt-1 min-h-[44px]"
                />
              </div>
            </div>
          </div>
          <Button
            onClick={addBlock}
            className="tap-spring w-full min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add to schedule
          </Button>
        </div>

        {/* Right: Weekly Calendar Grid or List View */}
        <div className="animate-fade-up stagger-2">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-48 rounded-2xl bg-[var(--color-surface-elevated)] animate-pulse"
                />
              ))}
            </div>
          ) : viewMode === "calendar" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {DAYS.map((day) => {
                const dayBlocks = blocks.filter((b) => (b.dayOfWeek || today) === day);
                const isToday = day === today;
                const totalMins = dayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
                return (
                  <section
                    key={day}
                    aria-label={`${day} study schedule`}
                    className={`hig-card p-3.5 flex flex-col gap-2.5 min-h-[190px] ${
                      isToday
                        ? "border-[var(--color-primary)]/45 ring-1 ring-[var(--color-primary)]/15"
                        : ""
                    }`}
                  >
                    <header className="flex items-center justify-between pb-2 border-b border-[var(--color-border)]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm">{day}</span>
                        {isToday && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-[var(--color-text-secondary)]">
                          {totalMins}m
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDayOfWeek(day);
                            document.getElementById("plan-goal")?.focus();
                          }}
                          aria-label={`Select ${day} to add study block`}
                          className="tap-spring w-7 h-7 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] grid place-items-center text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </header>

                    {dayBlocks.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-center py-6">
                        <button
                          type="button"
                          onClick={() => {
                            setDayOfWeek(day);
                            document.getElementById("plan-goal")?.focus();
                          }}
                          className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                        >
                          + Plan {day}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 flex-1">
                        {dayBlocks.map((b) => {
                          const tone = getSubjectTone(b.subject);
                          return (
                            <div
                              key={b.id}
                              className={`p-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] space-y-1.5 transition-opacity ${
                                b.done ? "opacity-60" : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-medium border truncate max-w-[140px] ${tone.badge}`}
                                >
                                  {b.subject}
                                </span>
                                <span className="text-[10px] font-mono text-[var(--color-text-secondary)] shrink-0">
                                  {b.timeSlot || "Any"} · {b.durationMinutes}m
                                </span>
                              </div>
                              <div
                                className={`text-xs font-semibold leading-snug ${b.done ? "line-through" : ""}`}
                              >
                                {b.title}
                              </div>
                              <div className="flex items-center justify-between gap-1 pt-1">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void toggleDone(b.id)}
                                    aria-label={b.done ? "Mark incomplete" : "Mark complete"}
                                    className={`tap-spring w-8 h-8 rounded-md grid place-items-center border ${
                                      b.done
                                        ? "bg-[var(--color-success)] text-white border-[var(--color-success)]"
                                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => launchSprint(b)}
                                    aria-label="Start focus sprint"
                                    className="tap-spring w-8 h-8 rounded-md bg-[var(--color-primary)]/12 text-[var(--color-primary)] grid place-items-center hover:bg-[var(--color-primary)] hover:text-white"
                                  >
                                    <Play className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void removeBlock(b.id)}
                                  aria-label="Delete study block"
                                  className="tap-spring w-8 h-8 rounded-md grid place-items-center text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {blocks.length === 0 ? (
                <div className="hig-card p-8 text-center text-sm text-[var(--color-text-secondary)]">
                  No study blocks planned yet. Schedule one on the left to get started.
                </div>
              ) : (
                blocks.map((b) => (
                  <article
                    key={b.id}
                    className="hig-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void toggleDone(b.id)}
                        aria-label={b.done ? "Mark block incomplete" : "Mark block complete"}
                        className={`tap-spring w-11 h-11 rounded-lg border grid place-items-center shrink-0 ${
                          b.done
                            ? "bg-[var(--color-success)] text-white border-[var(--color-success)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg)]"
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <div className="min-w-0">
                        <div
                          className={`font-semibold text-sm truncate ${b.done ? "line-through opacity-60" : ""}`}
                        >
                          {b.title}
                        </div>
                        <div className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${getSubjectTone(b.subject).badge}`}
                          >
                            {b.subject}
                          </span>
                          <span className="truncate">
                            {b.dayOfWeek || today} · {b.timeSlot || "Evening"} · {b.chapter} ·{" "}
                            {b.durationMinutes}m
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label="Move day"
                        value={b.dayOfWeek || today}
                        onChange={(e) => void moveBlockDay(b.id, e.target.value as DayName)}
                        className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-xs"
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        onClick={() => launchSprint(b)}
                        className="tap-spring flex-1 sm:flex-initial min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
                      >
                        <Play className="w-4 h-4 mr-1" /> Start Sprint
                      </Button>
                      <button
                        type="button"
                        onClick={() => void removeBlock(b.id)}
                        aria-label="Delete study block"
                        className="tap-spring w-11 h-11 grid place-items-center rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
