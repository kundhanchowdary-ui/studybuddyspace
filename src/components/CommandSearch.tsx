import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Search,
  FileText,
  Calendar,
  Sparkles,
  Users,
  Timer,
  Layers,
  Trophy,
  X,
  FolderKanban,
  Code2,
  GraduationCap,
} from "lucide-react";
import { idbGet } from "@/utils/offlineDb";

type QuickItem = {
  title: string;
  subtitle: string;
  to: string;
  icon: typeof Search;
};

const QUICK_ROUTES: QuickItem[] = [
  {
    title: "Notes & PDFs Workspace",
    subtitle: "Markdown notes, PDF annotation & Snip-to-Solve",
    to: "/notes",
    icon: FileText,
  },
  {
    title: "Classrooms & Combined Groups",
    subtitle: "Group chat, notes, works, resources, projects & polls",
    to: "/rooms",
    icon: FolderKanban,
  },
  {
    title: "Courses & Modules",
    subtitle: "Upload courses, track lessons & ask AI tutor",
    to: "/courses",
    icon: GraduationCap,
  },
  {
    title: "Code Practice Lab",
    subtitle: "Colab Python 3 / JS, Block Coding & Beginner Guide",
    to: "/code",
    icon: Code2,
  },
  {
    title: "Study Schedule Planner",
    subtitle: "Daily blocks & exam countdowns",
    to: "/planner",
    icon: Calendar,
  },
  {
    title: "AI Doubt Solver (Puter.js)",
    subtitle: "Progressive Socratic hints",
    to: "/solve",
    icon: Sparkles,
  },
  {
    title: "Find Chapter Buddies",
    subtitle: "Live struggle signals & waves",
    to: "/buddies",
    icon: Users,
  },
  { title: "Focus Pomodoro", subtitle: "25m / 50m study sprints", to: "/focus", icon: Timer },
  {
    title: "Flashcards & Mistakes",
    subtitle: "SM-2 spaced repetition",
    to: "/flashcards",
    icon: Layers,
  },
  {
    title: "Achievements & Badges",
    subtitle: "XP, streaks, and unlocks",
    to: "/badges",
    icon: Trophy,
  },
];

export function CommandSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [noteHits, setNoteHits] = useState<QuickItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    idbGet<Array<{ id: string; title: string; subject: string; chapter: string }>>(
      "sb_notes_v1",
    ).then((notes) => {
      if (!notes) return;
      setNoteHits(
        notes.map((n) => ({
          title: n.title,
          subtitle: `Note · ${n.subject} → ${n.chapter}`,
          to: "/notes",
          icon: FileText,
        })),
      );
    });
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const items = [...noteHits, ...QUICK_ROUTES].filter(
    (it) => !q || it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q),
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center p-4 pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--color-border)]">
          <Search className="w-5 h-5 text-[var(--color-text-secondary)]" aria-hidden="true" />
          <label htmlFor="global-cmd-search" className="sr-only">
            Search notes, PDFs, and study tools
          </label>
          <input
            id="global-cmd-search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tools, or chapters..."
            className="flex-1 bg-transparent text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none text-base"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-11 h-11 inline-flex items-center justify-center rounded-lg hover:bg-[var(--color-surface)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--color-text-secondary)]">
              No matching notes or tools found.
            </div>
          ) : (
            items.slice(0, 10).map((item, idx) => (
              <button
                key={`${item.to}-${idx}`}
                type="button"
                onClick={() => {
                  onClose();
                  navigate({ to: item.to as never });
                }}
                className="tap-spring w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-xl text-left hover:bg-[var(--color-surface)]"
              >
                <item.icon
                  className="w-4 h-4 text-[var(--color-primary)] shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{item.title}</div>
                  <div className="text-xs text-[var(--color-text-secondary)] truncate">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
