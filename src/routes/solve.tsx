import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { secureApiFetch } from "@/lib/csrf";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, SUBJECTS } from "@/config/study";
import { hasValidMagicBytes, sanitizeAiOutput, sanitizePlainText } from "@/utils/sanitize";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import {
  Sparkles,
  ImagePlus,
  X,
  Send,
  Square,
  BookmarkPlus,
  Layers,
  Users,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

declare global {
  interface Window {
    puter?: {
      ai?: {
        chat: (
          prompt: string | Array<{ role: string; content: unknown }>,
          options?: { model?: string; stream?: boolean },
        ) => Promise<
          | AsyncIterable<{ text?: string }>
          | { message?: { content?: string }; toString?: () => string }
        >;
      };
    };
  }
}

export const Route = createFileRoute("/solve")({
  component: Solve,
  head: () => ({
    meta: [
      { title: "AI Doubt Solver — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const SYSTEM_INSTRUCTION = `You are Study Buddy's Socratic AI tutor for students from Class 9 to College.
Do NOT spoil the final answer immediately. Format your response strictly with:
1. **Question Summary:** (1 concise line)
2. **Hint 1:** (concept to recall)
3. **Hint 2:** (formula or setup)
4. **Hint 3:** (guided step without final number)
5. Put the full **Step-by-step solution:** and **Final answer:** at the very end after a horizontal rule \`---\`.
Use Markdown and $...$ / $$...$$ for math.`;

function Solve() {
  const { user, loading } = useAuth();
  const { isOnline } = useOfflineSync();
  const navigate = useNavigate();

  const [subject, setSubject] = useState<string>("Physics");
  const [question, setQuestion] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  useEffect(() => {
    idbGet<{ imageData: string; subject?: string }>("sb_pending_snip_v1").then((snip) => {
      if (snip?.imageData) {
        setImageData(snip.imageData);
        if (snip.subject) setSubject(snip.subject);
        void idbSet("sb_pending_snip_v1", null);
        toast.success("PDF snip attached! Click Solve for progressive hints.");
      }
    });
  }, []);

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!ALLOWED_IMAGE_TYPES.includes(f.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      toast.error("Only PNG, JPEG, or WebP images are allowed.");
      return;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be under 6 MB.");
      return;
    }
    const valid = await hasValidMagicBytes(f, "image");
    if (!valid) {
      toast.error("Invalid image file signature.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageData(reader.result as string);
    reader.readAsDataURL(f);
  }

  async function solve() {
    if (!isOnline) {
      toast.error("AI Doubt Solver requires an internet connection.");
      return;
    }
    if (!question.trim() && !imageData) {
      toast.error("Enter a question or attach an image first.");
      return;
    }
    if (!window.puter?.ai?.chat) {
      setErrorMsg("Puter.js AI is still loading or blocked. Wait a moment or ask Chapter Buddies.");
      return;
    }

    cancelRef.current = false;
    setErrorMsg(null);
    setAnswer("");
    setShowSolution(false);
    setBusy(true);

    try {
      const cleanQ = sanitizePlainText(question, 2000);
      const userQuestion = `${cleanQ || "Read and guide me through the question in the attached problem."}${
        imageData ? "\n[Student attached an image of the problem]" : ""
      }`;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Please sign in to use the AI Doubt Solver.");
      }

      const guardRes = await secureApiFetch("/api/ai/solve", {
        method: "POST",
        accessToken: session.access_token,
        body: JSON.stringify({ task: "solve", subject, input: userQuestion }),
      });

      const guardJson = (await guardRes.json().catch(() => ({}))) as {
        systemPrompt?: string;
        sanitizedInput?: string;
        error?: { message?: string };
      };

      if (!guardRes.ok) {
        throw new Error(guardJson.error?.message || "Request blocked by AI security policy.");
      }

      const sysPrompt = guardJson.systemPrompt || SYSTEM_INSTRUCTION;
      const safeUserPrompt = guardJson.sanitizedInput || userQuestion;

      const result = await window.puter.ai.chat(
        [
          { role: "system", content: sysPrompt },
          { role: "user", content: safeUserPrompt },
        ],
        { stream: true },
      );

      if (result && Symbol.asyncIterator in Object(result)) {
        for await (const chunk of result as AsyncIterable<{ text?: string }>) {
          if (cancelRef.current) break;
          if (chunk?.text) {
            setAnswer((prev) => sanitizeAiOutput(prev + chunk.text));
          }
        }
      } else {
        const text =
          (result as { message?: { content?: string } })?.message?.content || String(result || "");
        setAnswer(sanitizeAiOutput(text));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI request failed";
      setErrorMsg(
        `${msg}. Puter.js uses your personal Puter session quota (no API key needed). Sign in to Puter if prompted, or ask Chapter Buddies.`,
      );
    } finally {
      setBusy(false);
    }
  }

  function stop() {
    cancelRef.current = true;
    setBusy(false);
  }

  const saveToNotes = async () => {
    if (!answer) return;
    const existing = (await idbGet<Array<Record<string, unknown>>>("sb_notes_v1")) || [];
    const newNote = {
      id: crypto.randomUUID(),
      subject,
      chapter: "AI Doubt Notes",
      title: sanitizePlainText(question || "Solved Problem", 80),
      contentMd: `**Question:** ${question || "(Image)"}\n\n${answer}`,
      tags: ["ai-hint"],
      isPublic: false,
      shareSlug: null,
      updatedAt: new Date().toISOString(),
    };
    await idbSet("sb_notes_v1", [newNote, ...existing]);
    toast.success("Saved to Notes!");
  };

  const saveToFlashcard = async () => {
    if (!answer) return;
    const existing = (await idbGet<Array<Record<string, unknown>>>("sb_flashcards_v1")) || [];
    const card = {
      id: crypto.randomUUID(),
      subject,
      chapter: "Doubt Review",
      frontMd: sanitizePlainText(question || "Solve attached problem", 400),
      backMd: answer.slice(0, 1200),
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: new Date().toISOString(),
    };
    await idbSet("sb_flashcards_v1", [card, ...existing]);
    toast.success("Added to Flashcards!");
  };

  // Split hints vs final solution at "---"
  const splitIdx = answer.indexOf("\n---");
  const hintsPart = splitIdx >= 0 ? answer.slice(0, splitIdx) : answer;
  const solutionPart = splitIdx >= 0 ? answer.slice(splitIdx + 4).trim() : "";

  return (
    <AppShell>
      <div className="mb-5 sm:mb-6 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          AI Doubt Solver{" "}
          <Sparkles className="w-6 h-6 text-[var(--accent-ai)]" aria-hidden="true" />
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Powered by Puter.js (your own session quota, zero API keys). Progressive hints before
          spoilers.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        <div className="hig-card-elevated p-4 sm:p-6 space-y-4 animate-fade-up stagger-1">
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.slice(0, 6).map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setSubject(s)}
                className={`tap-spring px-3.5 min-h-[40px] rounded-full text-xs font-medium border transition-colors ${
                  subject === s
                    ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                    : "bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <label htmlFor="solve-question" className="sr-only">
            Your study question
          </label>
          <Textarea
            id="solve-question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your question… e.g. 'A ball is thrown at 20 m/s at 30°. Find max height.'"
            className="min-h-[120px] sm:min-h-[150px] resize-none text-base"
            disabled={busy}
          />

          {imageData && (
            <div className="relative inline-block">
              <img
                src={imageData}
                alt="Uploaded problem"
                width={200}
                height={150}
                className="max-h-40 w-auto rounded-lg border border-[var(--color-border)]"
              />
              <button
                type="button"
                onClick={() => setImageData(null)}
                aria-label="Remove image"
                className="tap-spring absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[var(--color-danger)] text-white grid place-items-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={onPickImage}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="tap-spring min-h-[44px] w-full sm:w-auto"
            >
              <ImagePlus className="w-4 h-4 mr-2" /> Add image
            </Button>

            {busy ? (
              <Button
                type="button"
                variant="destructive"
                onClick={stop}
                className="tap-spring min-h-[44px] w-full sm:w-auto"
              >
                <Square className="w-4 h-4 mr-2" /> Stop
              </Button>
            ) : (
              <Button
                type="button"
                onClick={solve}
                disabled={!isOnline}
                className="tap-spring min-h-[44px] w-full sm:w-auto bg-[var(--accent-ai)] hover:opacity-90 text-white"
              >
                <Send className="w-4 h-4 mr-2" /> Get hints
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-4 animate-fade-up stagger-2">
          {errorMsg && (
            <div role="alert" className="hig-card p-4 border-[var(--color-danger)]/40 space-y-2.5">
              <p className="text-sm text-[var(--color-danger)]">{errorMsg}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={solve}
                  className="tap-spring min-h-[44px]"
                >
                  Retry
                </Button>
                <Link
                  to="/buddies"
                  search={{ stuck: true }}
                  className="tap-spring inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold"
                >
                  <Users className="w-3.5 h-3.5" /> Ask Chapter Buddies
                </Link>
              </div>
            </div>
          )}

          {busy || answer ? (
            <div className="hig-card-elevated p-4 sm:p-6 space-y-4">
              {busy && !answer && (
                <div className="space-y-2.5" aria-busy="true" aria-label="Thinking through hints">
                  <div className="text-xs font-semibold text-[var(--color-primary)]">
                    Preparing progressive hints...
                  </div>
                  <div className="h-4 w-3/4 rounded bg-[var(--color-border)] animate-pulse" />
                  <div className="h-4 w-1/2 rounded bg-[var(--color-border)] animate-pulse" />
                </div>
              )}

              {hintsPart && (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {hintsPart}
                  </ReactMarkdown>
                </div>
              )}

              {solutionPart && (
                <div className="border-t border-[var(--color-border)] pt-3">
                  <button
                    type="button"
                    aria-expanded={showSolution}
                    onClick={() => setShowSolution((v) => !v)}
                    className="tap-spring w-full flex items-center justify-between gap-2 min-h-[44px] px-3.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-sm font-semibold text-left"
                  >
                    <span>
                      {showSolution
                        ? "Hide full solution"
                        : "Reveal step-by-step solution & answer"}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${showSolution ? "rotate-180" : ""}`}
                    />
                  </button>
                  {showSolution && (
                    <div className="mt-3 prose prose-sm max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {solutionPart}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              )}

              {answer && !busy && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--color-border)]">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={saveToNotes}
                    className="tap-spring min-h-[44px]"
                  >
                    <BookmarkPlus className="w-4 h-4 mr-1.5" /> Save to Note
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={saveToFlashcard}
                    className="tap-spring min-h-[44px]"
                  >
                    <Layers className="w-4 h-4 mr-1.5" /> Make Flashcard
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden lg:flex hig-card border-[var(--accent-ai)]/20 p-8 flex-col items-center justify-center text-center min-h-[280px] space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-ai)]/15 text-[var(--accent-ai)] grid place-items-center mb-1">
                <Sparkles className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold">Progressive Socratic Hints</p>
              <p className="text-xs text-[var(--color-text-secondary)] max-w-xs">
                Type a question or attach a photo on the left. You’ll get step-by-step hints before
                seeing the final answer.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
