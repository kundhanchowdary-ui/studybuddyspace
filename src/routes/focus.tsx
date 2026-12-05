import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePomodoro } from "@/hooks/usePomodoro";
import { TIMER_PRESETS } from "@/config/study";
import { Play, Pause, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/focus")({
  component: Focus,
  head: () => ({
    meta: [
      { title: "Focus Pomodoro — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function Focus() {
  const {
    mode,
    focusMinutes,
    breakMinutes,
    secs,
    running,
    subject,
    chapter,
    setSubject,
    setChapter,
    setPreset,
    switchMode,
    toggle,
    reset,
  } = usePomodoro();

  const total = (mode === "focus" ? focusMinutes : breakMinutes) * 60;
  const pct = total > 0 ? ((total - secs) / total) * 100 : 0;
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const r = 126;
  const c = 2 * Math.PI * r;

  const activePresetId =
    TIMER_PRESETS.find((p) => p.focusMinutes === focusMinutes)?.id || TIMER_PRESETS[0].id;

  return (
    <AppShell>
      <div className="mb-6 animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-bold">Focus mode</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Runs in the background across tabs · earn 2 XP per focused minute.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        <div className="hig-card-elevated p-5 sm:p-8 lg:p-10 text-center animate-fade-up stagger-1">
          <div className="flex flex-col items-center gap-3 mb-6">
            <LiquidTabs
              ariaLabel="Timer duration presets"
              value={activePresetId}
              onChange={(id) => {
                const found = TIMER_PRESETS.find((p) => p.id === id);
                if (found) setPreset(found.focusMinutes, found.breakMinutes);
              }}
              options={TIMER_PRESETS.map((p) => ({ id: p.id, label: p.label }))}
            />

            <LiquidTabs
              ariaLabel="Focus or break mode"
              value={mode}
              onChange={(m) => switchMode(m)}
              options={[
                { id: "focus", label: `Focus ${focusMinutes}m` },
                { id: "break", label: `Break ${breakMinutes}m` },
              ]}
            />
          </div>

          <div className="relative w-60 h-60 sm:w-68 sm:h-68 mx-auto my-2">
            <svg
              className="relative w-full h-full -rotate-90"
              viewBox="0 0 300 300"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--color-primary)" />
                  <stop offset="100%" stopColor="var(--accent-ai)" />
                </linearGradient>
                <linearGradient id="breakRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--accent-teal)" />
                  <stop offset="100%" stopColor="var(--accent-sky)" />
                </linearGradient>
              </defs>
              <circle
                cx="150"
                cy="150"
                r={r}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="10"
              />
              <circle
                cx="150"
                cy="150"
                r={r}
                fill="none"
                stroke={mode === "focus" ? "url(#focusRingGrad)" : "url(#breakRingGrad)"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c - (c * pct) / 100}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <div
                  className="font-mono text-5xl md:text-6xl font-bold tabular-nums"
                  aria-live="off"
                >
                  {mm}:{ss}
                </div>
                <div className="text-xs text-[var(--color-text-secondary)] uppercase tracking-widest font-semibold mt-1">
                  {mode === "focus" ? (running ? "In focus" : "Ready") : "Take a breath"}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-center mt-6">
            <Button
              onClick={toggle}
              className="tap-spring rounded-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white min-h-[48px] px-8"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4 mr-2" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" /> Start
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={reset}
              aria-label="Reset timer"
              className="tap-spring rounded-full min-h-[48px] min-w-[48px]"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="hig-card p-5 sm:p-6 space-y-4 animate-fade-up stagger-2">
          <h2 className="text-base font-semibold">Tag this session</h2>
          <div>
            <Label htmlFor="focus-subject">Subject</Label>
            <Input
              id="focus-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={60}
              className="mt-1.5 min-h-[44px]"
            />
          </div>
          <div>
            <Label htmlFor="focus-chapter">Chapter</Label>
            <Input
              id="focus-chapter"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              maxLength={120}
              className="mt-1.5 min-h-[44px]"
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
