import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { sanitizePlainText } from "@/utils/sanitize";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { toast } from "sonner";
import { getSubjectTone } from "@/config/study";
import { AlertCircle, Search, Hand, Send, CheckCircle2, Flag, RefreshCw } from "lucide-react";

const searchSchema = z.object({ stuck: z.boolean().optional() });

export const Route = createFileRoute("/buddies")({
  component: Buddies,
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Chapter Buddies — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type Struggle = {
  id: string;
  user_id: string;
  subject: string;
  chapter: string;
  class_level: string | null;
  message: string | null;
  resolved: boolean;
  created_at: string;
  profiles?: {
    display_name: string;
    avatar_url: string | null;
    level: number;
    current_streak: number;
  };
};

type BuddyReply = {
  id: string;
  struggleId: string;
  author: string;
  type: "wave" | "hint";
  text?: string;
  createdAt: string;
};

function Buddies() {
  const { user, profile } = useAuth();
  const search = Route.useSearch();
  const [struggles, setStruggles] = useState<Struggle[]>([]);
  const [replies, setReplies] = useState<Record<string, BuddyReply[]>>({});
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [filterSubject, setFilterSubject] = useState("");
  const [showStuckForm, setShowStuckForm] = useState(!!search.stuck);
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [replyTarget, setReplyTarget] = useState<Struggle | null>(null);
  const [hintDraft, setHintDraft] = useState("");

  const fetchStruggles = async () => {
    setLoadingFeed(true);
    try {
      const { data } = await supabase
        .from("struggles")
        .select("*, profiles(display_name, avatar_url, level, current_streak)")
        .eq("resolved", false)
        .order("created_at", { ascending: false })
        .limit(30);
      setStruggles((data as Struggle[]) || []);
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    void fetchStruggles();
    idbGet<Record<string, BuddyReply[]>>("sb_buddy_replies_v1").then((r) => {
      if (r) setReplies(r);
    });
    idbGet<string[]>("sb_hidden_struggles_v1").then((h) => {
      if (h) setHiddenIds(h);
    });
  }, []);

  useEffect(() => {
    const ch = supabase
      .channel("struggles-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "struggles" },
        () => void fetchStruggles(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, []);

  const filtered = useMemo(() => {
    const visible = struggles.filter((s) => !hiddenIds.includes(s.id));
    if (!filterSubject.trim()) return visible;
    const q = filterSubject.toLowerCase();
    return visible.filter(
      (s) => s.subject.toLowerCase().includes(q) || s.chapter.toLowerCase().includes(q),
    );
  }, [struggles, hiddenIds, filterSubject]);

  const submitStruggle = async () => {
    if (!user) return;
    if (!subject.trim() || !chapter.trim()) {
      toast.error("Subject and chapter are required.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("struggles").insert({
        user_id: user.id,
        subject: sanitizePlainText(subject, 60),
        chapter: sanitizePlainText(chapter, 120),
        class_level: profile?.class_level ?? null,
        message: message.trim() ? sanitizePlainText(message, 240) : null,
      });
      if (error) throw error;
      toast.success("Signal posted! Same-chapter peers can now wave or send hints.");
      setSubject("");
      setChapter("");
      setMessage("");
      setShowStuckForm(false);
      await fetchStruggles();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to post");
    } finally {
      setBusy(false);
    }
  };

  const sendResponse = async (s: Struggle, type: "wave" | "hint", text?: string) => {
    const entry: BuddyReply = {
      id: crypto.randomUUID(),
      struggleId: s.id,
      author: profile?.display_name || "Peer",
      type,
      text: text ? sanitizePlainText(text, 500) : undefined,
      createdAt: new Date().toISOString(),
    };
    const next = { ...replies, [s.id]: [...(replies[s.id] || []), entry] };
    setReplies(next);
    await idbSet("sb_buddy_replies_v1", next);
    if (user) {
      await supabase.from("user_badges").insert({ user_id: user.id, badge_code: "buddy_finder" });
    }
    toast.success(type === "wave" ? "Wave sent!" : "Hint shared with peer!");
    setReplyTarget(null);
    setHintDraft("");
  };

  const resolveStruggle = async (id: string) => {
    await supabase.from("struggles").update({ resolved: true }).eq("id", id);
    toast.success("Marked as resolved!");
    await fetchStruggles();
  };

  const hideReport = async (id: string) => {
    const next = [...hiddenIds, id];
    setHiddenIds(next);
    await idbSet("sb_hidden_struggles_v1", next);
    toast.success("Post hidden & reported for review.");
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold">Chapter Buddies</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Live signals from peers grinding the same chapter — zero webcams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchStruggles()}
          aria-label="Refresh struggle feed"
          className="tap-spring w-11 h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] grid place-items-center shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loadingFeed ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        <div className="space-y-4 animate-fade-up stagger-1">
          <Button
            onClick={() => setShowStuckForm((v) => !v)}
            className="tap-spring w-full min-h-[48px] bg-[var(--accent-coral)] hover:opacity-90 text-white font-semibold"
          >
            <AlertCircle className="w-5 h-5 mr-2" />
            I'm stuck right now
          </Button>

          {showStuckForm && (
            <div className="hig-card-elevated p-4 sm:p-5 space-y-3">
              <h2 className="text-base font-semibold">Post a chapter struggle</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div>
                  <Label htmlFor="stuck-subject">Subject</Label>
                  <Input
                    id="stuck-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    maxLength={60}
                    className="mt-1 min-h-[44px]"
                  />
                </div>
                <div>
                  <Label htmlFor="stuck-chapter">Chapter / Topic</Label>
                  <Input
                    id="stuck-chapter"
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    maxLength={120}
                    className="mt-1 min-h-[44px]"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="stuck-msg">What is blocking you? (optional)</Label>
                <Input
                  id="stuck-msg"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={240}
                  className="mt-1 min-h-[44px]"
                />
              </div>
              <Button
                disabled={busy}
                onClick={submitStruggle}
                className="tap-spring w-full min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
              >
                {busy ? "Posting..." : "Send struggle signal"}
              </Button>
            </div>
          )}

          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
            <label htmlFor="buddy-filter" className="sr-only">
              Filter by subject or chapter
            </label>
            <Input
              id="buddy-filter"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              placeholder="Filter by subject or chapter..."
              className="pl-10 min-h-[44px]"
            />
          </div>
        </div>

        <div className="animate-fade-up stagger-2">
          {loadingFeed ? (
            <div className="space-y-3" aria-busy="true">
              <div className="h-28 rounded-xl bg-[var(--color-border)] animate-pulse" />
              <div className="h-28 rounded-xl bg-[var(--color-border)] animate-pulse" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="hig-card p-8 text-center">
              <p className="text-sm text-[var(--color-text-secondary)]">
                No active struggle signals match right now. Post one or try the AI Doubt Solver.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filtered.map((s) => {
                const isMine = s.user_id === user?.id;
                const initials = (s.profiles?.display_name || "S").slice(0, 2).toUpperCase();
                const cardReplies = replies[s.id] || [];
                return (
                  <article key={s.id} className="hig-card p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                      <div className="flex gap-3 items-start flex-1 min-w-0">
                        <Avatar className="w-10 h-10 shrink-0">
                          <AvatarImage
                            src={s.profiles?.avatar_url || undefined}
                            alt={`${s.profiles?.display_name || "Student"}'s avatar`}
                          />
                          <AvatarFallback className="bg-[var(--color-primary)] text-white text-xs font-bold">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">
                              {s.profiles?.display_name || "Student"}
                            </span>
                            {isMine && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold">
                                YOU
                              </span>
                            )}
                            <span className="text-xs text-[var(--color-text-secondary)]">
                              Lvl {s.profiles?.level ?? 1} · {s.profiles?.current_streak ?? 0}d
                              streak
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${getSubjectTone(s.subject).badge}`}
                            >
                              {s.subject}
                            </span>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] font-medium">
                              {s.chapter}
                            </span>
                          </div>
                          {s.message && <p className="text-sm mt-2">{s.message}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                        {isMine ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void resolveStruggle(s.id)}
                            className="tap-spring min-h-[44px]"
                          >
                            <CheckCircle2 className="w-4 h-4 mr-1 text-[var(--color-success)]" />
                            Resolve
                          </Button>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void sendResponse(s, "wave")}
                              className="tap-spring min-h-[44px]"
                            >
                              <Hand className="w-4 h-4 mr-1" />
                              Wave
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => setReplyTarget(s)}
                              className="tap-spring min-h-[44px] bg-[var(--color-primary)] text-white"
                            >
                              Hint
                            </Button>
                            <button
                              type="button"
                              onClick={() => void hideReport(s.id)}
                              aria-label="Report and hide post"
                              className="tap-spring w-11 h-11 grid place-items-center rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                            >
                              <Flag className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {cardReplies.length > 0 && (
                      <div className="sm:pl-12 space-y-1.5 border-t border-[var(--color-border)] pt-2.5">
                        {cardReplies.map((r) => (
                          <div
                            key={r.id}
                            className="text-xs bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg px-3 py-2"
                          >
                            <span className="font-semibold">{r.author}: </span>
                            {r.type === "wave" ? "Waved to study together!" : r.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Structured Hint Modal */}
      {replyTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Send a chapter hint"
        >
          <div className="w-full max-w-md hig-card-elevated p-5 space-y-3">
            <h2 className="text-base font-semibold">
              Send a hint for {replyTarget.subject} — {replyTarget.chapter}
            </h2>
            <Label htmlFor="buddy-hint-input">Your hint (no full spoiler needed)</Label>
            <Input
              id="buddy-hint-input"
              value={hintDraft}
              onChange={(e) => setHintDraft(e.target.value)}
              maxLength={500}
              className="min-h-[44px]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setReplyTarget(null)}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button
                disabled={!hintDraft.trim()}
                onClick={() => void sendResponse(replyTarget, "hint", hintDraft)}
                className="min-h-[44px] bg-[var(--color-primary)] text-white"
              >
                <Send className="w-4 h-4 mr-1.5" />
                Send hint
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
