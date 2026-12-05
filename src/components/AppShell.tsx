import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  FileText,
  Calendar,
  Sparkles,
  Users,
  Timer,
  Layers,
  Trophy,
  User,
  Search,
  WifiOff,
  CloudUpload,
  Menu,
  X,
  Pause,
  Play,
  FolderKanban,
  Code2,
  GraduationCap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState, type ReactNode } from "react";
import { CommandSearch } from "@/components/CommandSearch";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { usePomodoro } from "@/hooks/usePomodoro";

const SIDEBAR_ITEMS = [
  { to: "/dashboard", icon: Home, label: "Home" },
  { to: "/notes", icon: FileText, label: "Notes & PDFs" },
  { to: "/rooms", icon: FolderKanban, label: "Rooms & Groups" },
  { to: "/courses", icon: GraduationCap, label: "Courses" },
  { to: "/code", icon: Code2, label: "Code Lab" },
  { to: "/planner", icon: Calendar, label: "Planner" },
  { to: "/solve", icon: Sparkles, label: "AI Solver" },
  { to: "/buddies", icon: Users, label: "Buddies" },
  { to: "/focus", icon: Timer, label: "Focus" },
  { to: "/flashcards", icon: Layers, label: "Flashcards" },
  { to: "/badges", icon: Trophy, label: "Badges" },
  { to: "/profile", icon: User, label: "Settings" },
];

// 4 primary thumb-zone tabs + More = 5 clean mobile/tablet bottom slots (uncongested)
const MOBILE_PRIMARY = [
  { to: "/dashboard", icon: Home, label: "Home" },
  { to: "/notes", icon: FileText, label: "Notes" },
  { to: "/solve", icon: Sparkles, label: "Solve" },
  { to: "/focus", icon: Timer, label: "Focus" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const { isOnline, outbox, syncNow } = useOfflineSync();
  const { secs, running, mode, toggle } = usePomodoro();
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  return (
    <div className="min-h-screen pb-28 lg:pb-10 lg:pl-60 bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      {/* Desktop Left Sidebar (lg+ so tablets get full width + bottom/drawer nav) */}
      <aside
        aria-label="Workspace navigation"
        className="hidden lg:flex fixed left-0 top-0 bottom-0 w-60 p-4 flex-col gap-1 border-r border-[var(--color-border)] bg-[var(--color-surface)] z-40"
      >
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 px-2 py-2 mb-4 rounded-xl tap-spring"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white flex items-center justify-center font-bold text-xs">
            SB
          </div>
          <span className="font-semibold text-base tracking-tight">Study Buddy</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="tap-spring flex items-center justify-between px-3 py-2 mb-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] min-h-[44px]"
        >
          <span className="flex items-center gap-2">
            <Search className="w-4 h-4" aria-hidden="true" />
            Quick jump...
          </span>
          <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-border)]">
            Ctrl K
          </kbd>
        </button>

        <nav className="flex-1 space-y-0.5 overflow-y-auto" aria-label="Primary sections">
          {SIDEBAR_ITEMS.map((item) => {
            const active = loc.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to as never}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tap-spring flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px]",
                  active
                    ? "bg-[var(--color-primary)] text-white"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <item.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 lg:hidden">
          <Link
            to="/dashboard"
            className="tap-spring flex items-center gap-2 font-semibold text-sm min-h-[44px]"
          >
            <span className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white grid place-items-center text-xs font-bold">
              SB
            </span>
            <span>Study Buddy</span>
          </Link>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] animate-pulse"
            aria-hidden="true"
          />
          <span>Workspace</span>
        </div>

        <div className="flex items-center gap-2">
          {outbox.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setQueueOpen((v) => !v)}
                className="tap-spring inline-flex items-center gap-1.5 px-3 h-11 rounded-lg border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-xs font-semibold text-[var(--color-warning)]"
                aria-label={`${outbox.length} offline changes queued`}
              >
                <CloudUpload className="w-4 h-4" />
                <span>{outbox.length} queued</span>
              </button>
              {queueOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg p-3 z-50 animate-pop-spring">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold">Pending Offline Sync</span>
                    {isOnline && (
                      <button
                        type="button"
                        onClick={() => {
                          void syncNow();
                          setQueueOpen(false);
                        }}
                        className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        Sync now
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs text-[var(--color-text-secondary)]">
                    {outbox.map((item) => (
                      <li
                        key={item.id}
                        className="truncate py-1 border-b border-[var(--color-border)] last:border-0"
                      >
                        {item.label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open workspace search"
            className="lg:hidden tap-spring inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-2.5 bg-[var(--color-warning)]/15 border-b border-[var(--color-warning)]/30 text-xs font-medium text-[var(--color-warning)] flex items-center justify-center gap-2 text-center"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            Offline mode — viewing cached study materials. Changes sync automatically on reconnect.
          </span>
        </div>
      )}

      {/* Fluid Responsive Main Container (fills desktop cleanly, breathes on mobile/tablet) */}
      <main
        id="main-content"
        className="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-7"
      >
        {children}
      </main>

      {/* Persistent Floating Mini-Timer */}
      {running && !loc.pathname.startsWith("/focus") && (
        <div className="fixed bottom-24 lg:bottom-6 right-4 sm:right-6 z-40 flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg animate-pop-spring">
          <span
            className="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-pulse"
            aria-hidden="true"
          />
          <Link
            to="/focus"
            className="font-mono text-sm font-semibold tabular-nums text-[var(--color-text-primary)] px-1"
          >
            {mode === "focus" ? "Focus" : "Break"} {mm}:{ss}
          </Link>
          <button
            type="button"
            onClick={toggle}
            aria-label={running ? "Pause timer" : "Resume timer"}
            className="tap-spring w-10 h-10 rounded-full bg-[var(--color-primary)] text-white grid place-items-center"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Mobile & Tablet Bottom Nav (Thumb Zone, 5 spacious slots) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-md px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))]"
      >
        <div className="max-w-lg mx-auto flex justify-around items-center">
          {MOBILE_PRIMARY.map((item) => {
            const active = loc.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to as never}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tap-spring flex flex-col items-center justify-center min-w-[56px] min-h-[48px] px-2 py-1 rounded-xl",
                  active ? "text-[var(--color-primary)]" : "text-[var(--color-text-secondary)]",
                )}
              >
                <item.icon
                  className={cn("w-5 h-5 transition-transform", active && "scale-110")}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium mt-0.5">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="More workspace tools"
            className="tap-spring flex flex-col items-center justify-center min-w-[56px] min-h-[48px] px-2 py-1 rounded-xl text-[var(--color-text-secondary)]"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium mt-0.5">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile & Tablet "More" Bottom Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="More study tools"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-t-2xl bg-[var(--color-surface)] border-t border-[var(--color-border)] p-5 pb-[max(24px,env(safe-area-inset-bottom))] animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--color-border)] mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Workspace Tools</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="w-11 h-11 grid place-items-center rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {SIDEBAR_ITEMS.filter((s) => !MOBILE_PRIMARY.some((m) => m.to === s.to)).map(
                (item) => (
                  <Link
                    key={item.to}
                    to={item.to as never}
                    onClick={() => setMoreOpen(false)}
                    className="tap-spring flex items-center gap-3 p-3.5 min-h-[52px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-medium"
                  >
                    <item.icon
                      className="w-4 h-4 text-[var(--color-primary)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
