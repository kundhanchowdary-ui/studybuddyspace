import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getSubjectTone } from "@/config/study";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { idbGet } from "@/utils/offlineDb";
import {
  Flame,
  Timer,
  AlertCircle,
  Sparkles,
  BookOpen,
  FileText,
  Calendar,
  Layers,
  RefreshCw,
  ArrowUpRight,
  Users,
  FolderKanban,
  Code2,
  GraduationCap,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [{ title: "Home — Study Buddy" }, { name: "robots", content: "noindex, nofollow" }],
  }),
});

type Subj = { subject: string; current_chapter: string | null };

function Dashboard() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subj[]>([]);
  const [activeBuddies, setActiveBuddies] = useState(0);
  const [todayStruggles, setTodayStruggles] = useState(0);
  const [dueCards, setDueCards] = useState(0);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
    if (!loading && profile && !profile.onboarded) navigate({ to: "/onboarding" });
  }, [user, profile, loading, navigate]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    try {
      const [subjRes, buddyRes, struggleRes, cards] = await Promise.all([
        supabase.from("user_subjects").select("subject, current_chapter").eq("user_id", user.id),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase
          .from("struggles")
          .select("id", { count: "exact", head: true })
          .eq("resolved", false),
        idbGet<Array<{ nextReviewAt: string }>>("sb_flashcards_v1"),
      ]);
      setSubjects(subjRes.data || []);
      setActiveBuddies(buddyRes.count || 0);
      setTodayStruggles(struggleRes.count || 0);
      const due = (cards || []).filter(
        (c) => new Date(c.nextReviewAt).getTime() <= Date.now(),
      ).length;
      setDueCards(due);
    } finally {
      setFetching(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`dashboard-live-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_subjects", filter: `user_id=eq.${user.id}` },
        () => void loadData(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "struggles" },
        () => void loadData(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, loadData]);

  if (loading || !profile) {
    return (
      <AppShell>
        <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
          <div className="h-24 rounded-2xl bg-[var(--color-surface)] animate-pulse" />
          <div className="grid lg:grid-cols-[1.35fr_1fr] gap-4">
            <div className="h-64 rounded-xl bg-[var(--color-surface)] animate-pulse" />
            <div className="h-64 rounded-xl bg-[var(--color-surface)] animate-pulse" />
          </div>
        </div>
      </AppShell>
    );
  }

  const xpProgress = ((profile.xp % 100) / 100) * 100;
  const greeting =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <AppShell>
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4 mb-5 sm:mb-6 animate-fade-up">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--color-text-secondary)]">{greeting}</p>
          <h1 className="text-2xl sm:text-3xl font-bold truncate">
            Hey {profile.display_name.split(" ")[0]}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          aria-label="Refresh dashboard"
          className="tap-spring w-11 h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] grid place-items-center shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${fetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Phone & Tablet-First 3D Momentum Banner + Asymmetric 2-Column Workspace */}
      <div className="grid lg:grid-cols-[1.35fr_1fr] xl:grid-cols-[1.5fr_1fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        {/* Top on Phone/Tablet: Live Status & Struggle Signal */}
        <div className="space-y-4 lg:order-2 animate-fade-up">
          <section aria-labelledby="progress-heading" className="studio-3d-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                  Live Study Momentum
                </span>
                <h2 id="progress-heading" className="text-base font-bold mt-0.5">
                  Level {profile.level} · {profile.class_level || "Student"}
                </h2>
              </div>
              <Link
                to="/focus"
                className="tap-spring inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-full bg-[var(--color-primary)] text-white text-xs font-semibold hover:bg-[var(--color-primary-hover)]"
              >
                <Timer className="w-3.5 h-3.5" /> Start Sprint
              </Link>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--color-text-secondary)]">XP Progress</span>
                <span className="font-mono font-semibold text-[var(--accent-streak)]">
                  {profile.xp % 100} / 100 XP
                </span>
              </div>
              <div className="h-2.5 bg-[var(--color-bg)] rounded-full overflow-hidden border border-[var(--color-border)]">
                <div
                  className="h-full xp-bar-fill transition-all duration-500 rounded-full"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[var(--accent-streak)]/8 border border-[var(--accent-streak)]/20">
                <div className="text-xs text-[var(--color-text-secondary)]">Streak</div>
                <div className="text-xl font-bold mt-0.5 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[var(--accent-streak)]" aria-hidden="true" />
                  {profile.current_streak}d
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--accent-teal)]/8 border border-[var(--accent-teal)]/20">
                <div className="text-xs text-[var(--color-text-secondary)]">Total Focus</div>
                <div className="text-xl font-bold mt-0.5 text-[var(--accent-teal)]">
                  {Math.floor(profile.total_focus_minutes / 60)}h
                </div>
              </div>
            </div>
          </section>

          <Link
            to="/buddies"
            search={{ stuck: true }}
            className="studio-3d-card border-[var(--accent-coral)]/25 p-4 sm:p-5 flex items-start gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-coral)] text-white grid place-items-center shrink-0">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">I'm stuck on a chapter</span>
                <ArrowUpRight className="w-4 h-4 text-[var(--accent-coral)]" aria-hidden="true" />
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                {todayStruggles} peers stuck right now · {activeBuddies} students live
              </p>
            </div>
          </Link>
        </div>

        {/* Interactive 3D Workspace Tiles & Active Subjects */}
        <div className="space-y-6 lg:order-1">
          <section aria-labelledby="tools-heading" className="animate-fade-up stagger-1">
            <h2 id="tools-heading" className="text-base font-semibold mb-3">
              Interactive Workspace
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <ToolTile
                to="/notes"
                icon={FileText}
                title="Notes & PDFs"
                desc="Attach & snip"
                toneClass="bg-[var(--accent-teal)]/12 text-[var(--accent-teal)]"
                borderClass="hover:border-[var(--accent-teal)]/45"
              />
              <ToolTile
                to="/rooms"
                icon={FolderKanban}
                title="Rooms & Groups"
                desc="Chat, works, polls"
                toneClass="bg-[var(--color-primary)]/12 text-[var(--color-primary)]"
                borderClass="hover:border-[var(--color-primary)]/45"
              />
              <ToolTile
                to="/courses"
                icon={GraduationCap}
                title="Courses"
                desc="Upload & learn"
                toneClass="bg-[var(--accent-streak)]/12 text-[var(--accent-streak)]"
                borderClass="hover:border-[var(--accent-streak)]/45"
              />
              <ToolTile
                to="/code"
                icon={Code2}
                title="Code & Blocks"
                desc="Colab Py / JS"
                toneClass="bg-[var(--accent-sky)]/12 text-[var(--accent-sky)]"
                borderClass="hover:border-[var(--accent-sky)]/45"
              />
              <ToolTile
                to="/planner"
                icon={Calendar}
                title="Planner"
                desc="Calendar grid"
                toneClass="bg-[var(--accent-streak)]/12 text-[var(--accent-streak)]"
                borderClass="hover:border-[var(--accent-streak)]/45"
              />
              <ToolTile
                to="/solve"
                icon={Sparkles}
                title="AI Solver"
                desc="Puter.js hints"
                toneClass="bg-[var(--accent-ai)]/12 text-[var(--accent-ai)]"
                borderClass="hover:border-[var(--accent-ai)]/45"
              />
              <ToolTile
                to="/flashcards"
                icon={Layers}
                title="Flashcards"
                desc={`${dueCards} due today`}
                toneClass="bg-[var(--color-success)]/12 text-[var(--color-success)]"
                borderClass="hover:border-[var(--color-success)]/45"
              />
              <ToolTile
                to="/buddies"
                icon={Users}
                title="Buddies"
                desc="Peer signals"
                toneClass="bg-[var(--accent-coral)]/12 text-[var(--accent-coral)]"
                borderClass="hover:border-[var(--accent-coral)]/45"
              />
            </div>
          </section>

          <section aria-labelledby="chapters-heading" className="animate-fade-up stagger-2">
            <div className="flex items-center justify-between mb-3">
              <h2 id="chapters-heading" className="text-base font-semibold">
                Continue studying
              </h2>
              <Link
                to="/profile"
                className="text-xs font-medium text-[var(--color-primary)] hover:underline"
              >
                Edit subjects
              </Link>
            </div>
            {fetching ? (
              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div className="h-20 rounded-xl bg-[var(--color-surface)] animate-pulse" />
                <div className="h-20 rounded-xl bg-[var(--color-surface)] animate-pulse" />
              </div>
            ) : subjects.length === 0 ? (
              <div className="hig-card p-5 text-center">
                <p className="text-sm text-[var(--color-text-secondary)]">
                  No subjects selected yet.
                </p>
                <Link
                  to="/profile"
                  className="tap-spring inline-flex items-center justify-center mt-3 px-4 min-h-[44px] rounded-lg bg-[var(--color-primary)] text-white text-sm font-semibold"
                >
                  Add your subjects
                </Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                {subjects.map((s) => {
                  const tone = getSubjectTone(s.subject);
                  return (
                    <Link
                      key={s.subject}
                      to="/notes"
                      className={`studio-3d-tile ${tone.borderHover} p-4 flex items-center gap-3`}
                    >
                      <div
                        className={`w-10 h-10 rounded-lg ${tone.iconBg} grid place-items-center shrink-0`}
                      >
                        <BookOpen className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm truncate">{s.subject}</div>
                        <div className="text-xs text-[var(--color-text-secondary)] truncate">
                          {s.current_chapter || "Open chapter notes & PDFs"}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function ToolTile({
  to,
  icon: Icon,
  title,
  desc,
  toneClass,
  borderClass,
}: {
  to: string;
  icon: typeof FileText;
  title: string;
  desc: string;
  toneClass: string;
  borderClass: string;
}) {
  return (
    <Link
      to={to as never}
      className={`studio-3d-tile ${borderClass} p-3.5 sm:p-4 flex items-center gap-3 min-h-[68px]`}
    >
      <div className={`w-10 h-10 rounded-xl ${toneClass} grid place-items-center shrink-0`}>
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="font-semibold text-xs sm:text-sm truncate">{title}</div>
        <div className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] truncate">
          {desc}
        </div>
      </div>
    </Link>
  );
}
