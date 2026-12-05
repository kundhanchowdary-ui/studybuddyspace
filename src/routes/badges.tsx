import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { ALL_BADGES } from "@/config/study";

export const Route = createFileRoute("/badges")({
  component: Badges,
  head: () => ({
    meta: [
      { title: "Achievements — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function Badges() {
  const { user, profile } = useAuth();
  const [earned, setEarned] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    supabase
      .from("user_badges")
      .select("badge_code")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (active) {
          setEarned(new Set((data || []).map((b) => b.badge_code)));
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <AppShell>
      <div className="mb-6 animate-fade-up">
        <h1 className="text-2xl md:text-3xl font-bold">Achievements</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          {earned.size} of {ALL_BADGES.length} unlocked
        </p>
      </div>

      <div className="hig-card-elevated border-[var(--accent-streak)]/25 p-5 sm:p-6 mb-6 flex flex-wrap items-center justify-between gap-4 animate-fade-up stagger-1">
        <div>
          <div className="text-3xl font-bold text-[var(--accent-streak)]">
            {profile?.xp ?? 0} XP
          </div>
          <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Level {profile?.level ?? 1}
          </div>
        </div>
        <div className="flex gap-6 text-sm">
          <div>
            <div className="text-xl font-bold">{profile?.current_streak ?? 0}d</div>
            <div className="text-xs text-[var(--color-text-secondary)]">Current streak</div>
          </div>
          <div>
            <div className="text-xl font-bold">{profile?.longest_streak ?? 0}d</div>
            <div className="text-xs text-[var(--color-text-secondary)]">Best streak</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-[var(--color-surface-elevated)] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 animate-fade-up stagger-2">
          {ALL_BADGES.map((b) => {
            const got = earned.has(b.code);
            return (
              <article
                key={b.code}
                className={`hig-card p-4 sm:p-5 flex items-center gap-4 transition-all ${
                  got
                    ? "hig-card-interactive border-[var(--accent-streak)]/45 bg-[var(--accent-streak)]/5"
                    : "opacity-55 grayscale"
                }`}
              >
                <div className="text-3xl shrink-0" aria-hidden="true">
                  {b.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-sm">{b.name}</h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{b.desc}</p>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 ${
                    got ? "text-[var(--accent-streak)]" : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {got ? "Unlocked" : "Locked"}
                </span>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
