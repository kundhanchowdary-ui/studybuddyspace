import { createFileRoute } from "@tanstack/react-router";
import { Layers, Plus, RotateCw, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SUBJECTS, getSubjectTone } from "@/config/study";
import { generateFlashcardsWithPuter } from "@/lib/ai";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/flashcards")({
  component: FlashcardsPage,
});

interface Flashcard {
  id: string;
  subject: string;
  chapter: string;
  frontMd: string;
  backMd: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
}

const STORAGE_KEY = "sb_flashcards_v1";

function applySm2(card: Flashcard, quality: 1 | 3 | 4 | 5): Flashcard {
  let { easeFactor, intervalDays, repetitions } = card;
  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
    easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  }
  const nextDate = new Date(Date.now() + intervalDays * 86_400_000).toISOString();
  return { ...card, easeFactor, intervalDays, repetitions, nextReviewAt: nextDate };
}

function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [flipped, setFlipped] = useState(false);

  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [chapter, setChapter] = useState("Core Concepts");
  const [frontMd, setFrontMd] = useState("");
  const [backMd, setBackMd] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    idbGet<Flashcard[]>(STORAGE_KEY).then((stored) => {
      setCards(stored || []);
      setLoading(false);
    });
  }, []);

  const saveCards = async (next: Flashcard[]) => {
    setCards(next);
    await idbSet(STORAGE_KEY, next);
  };

  const now = Date.now();
  const dueCards = cards.filter((c) => new Date(c.nextReviewAt).getTime() <= now);
  const activeCard = dueCards[0] || null;

  const rateActive = async (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard) return;
    const updated = applySm2(activeCard, quality);
    await saveCards(cards.map((c) => (c.id === updated.id ? updated : c)));
    setFlipped(false);
  };

  const addManualCard = async () => {
    if (!frontMd.trim() || !backMd.trim()) {
      toast.error("Enter both front and back text.");
      return;
    }
    const card: Flashcard = {
      id: crypto.randomUUID(),
      subject,
      chapter: sanitizePlainText(chapter, 100) || "General",
      frontMd: sanitizePlainText(frontMd, 400),
      backMd: sanitizePlainText(backMd, 1200),
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: new Date().toISOString(),
    };
    await saveCards([card, ...cards]);
    setFrontMd("");
    setBackMd("");
    toast.success("Flashcard added!");
  };

  const generateWithAi = async () => {
    if (!aiTopic.trim()) {
      toast.error("Enter a chapter or topic for Puter.js AI.");
      return;
    }
    setAiBusy(true);
    try {
      const generated = await generateFlashcardsWithPuter(subject, aiTopic.trim());
      if (generated.length === 0) {
        toast.error("No cards returned. Try a more specific topic.");
        return;
      }
      const created: Flashcard[] = generated.map((g) => ({
        id: crypto.randomUUID(),
        subject,
        chapter: sanitizePlainText(aiTopic, 80),
        frontMd: g.front,
        backMd: g.back,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        nextReviewAt: new Date().toISOString(),
      }));
      await saveCards([...created, ...cards]);
      setAiTopic("");
      toast.success(`Generated ${created.length} flashcards via Puter.js!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI generation failed");
    } finally {
      setAiBusy(false);
    }
  };

  const deleteCard = async (id: string) => {
    await saveCards(cards.filter((c) => c.id !== id));
    setFlipped(false);
    toast.success("Card deleted.");
  };

  return (
    <AppShell>
      <div className="mb-5 sm:mb-6 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          Flashcards <Layers className="w-6 h-6 text-[var(--accent-teal)]" aria-hidden="true" />
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          SM-2 spaced repetition · {dueCards.length} due today · {cards.length} total cards.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        {/* Left: Review Stage */}
        <div className="space-y-4 animate-fade-up stagger-1">
          {loading ? (
            <div className="h-64 rounded-2xl bg-[var(--color-surface)] animate-pulse" />
          ) : !activeCard ? (
            <div className="hig-card-elevated p-8 sm:p-10 text-center space-y-2">
              <Layers className="w-8 h-8 text-[var(--color-primary)] mx-auto" aria-hidden="true" />
              <h2 className="text-lg font-semibold">All caught up!</h2>
              <p className="text-sm text-[var(--color-text-secondary)] max-w-sm mx-auto">
                No cards are due right now. Generate a deck with Puter.js AI or add a card on the
                right.
              </p>
            </div>
          ) : (
            <div className="hig-card-elevated p-5 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
                <span
                  className={`px-2.5 py-1 rounded-full font-semibold border ${getSubjectTone(activeCard.subject).badge}`}
                >
                  {activeCard.subject} · {activeCard.chapter}
                </span>
                <button
                  type="button"
                  onClick={() => void deleteCard(activeCard.id)}
                  aria-label="Delete active card"
                  className="tap-spring w-10 h-10 grid place-items-center rounded-lg hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="min-h-[180px] flex flex-col justify-center p-4 sm:p-6 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)]">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--color-text-secondary)] mb-2">
                  {flipped ? "Answer" : "Prompt"}
                </div>
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {flipped ? activeCard.backMd : activeCard.frontMd}
                  </ReactMarkdown>
                </div>
              </div>

              {!flipped ? (
                <Button
                  onClick={() => setFlipped(true)}
                  className="tap-spring w-full min-h-[48px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
                >
                  <RotateCw className="w-4 h-4 mr-2" /> Show Answer
                </Button>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => void rateActive(1)}
                    className="tap-spring min-h-[44px] text-[var(--color-danger)]"
                  >
                    Again (1d)
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void rateActive(3)}
                    className="tap-spring min-h-[44px]"
                  >
                    Hard
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void rateActive(4)}
                    className="tap-spring min-h-[44px] text-[var(--color-primary)]"
                  >
                    Good
                  </Button>
                  <Button
                    onClick={() => void rateActive(5)}
                    className="tap-spring min-h-[44px] bg-[var(--color-success)] text-white"
                  >
                    Easy
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: AI Generator + Manual Builder */}
        <div className="space-y-4 animate-fade-up stagger-2">
          <div className="hig-card-elevated border-[var(--accent-ai)]/25 p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-ai)]" aria-hidden="true" />
              Generate Deck with Puter.js AI
            </h2>
            <div>
              <Label htmlFor="fc-subject">Subject</Label>
              <select
                id="fc-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="fc-ai-topic">Chapter or Topic</Label>
              <Input
                id="fc-ai-topic"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g. Newton's Laws of Motion"
                maxLength={200}
                className="mt-1 min-h-[44px]"
              />
            </div>
            <Button
              disabled={aiBusy}
              onClick={generateWithAi}
              className="tap-spring w-full min-h-[44px] bg-[var(--accent-ai)] hover:opacity-90 text-white"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              {aiBusy ? "Generating 5 cards..." : "Generate 5 Flashcards"}
            </Button>
          </div>

          <div className="hig-card p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-semibold">Add custom card</h2>
            <div>
              <Label htmlFor="fc-chapter">Chapter</Label>
              <Input
                id="fc-chapter"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                maxLength={100}
                className="mt-1 min-h-[44px]"
              />
            </div>
            <div>
              <Label htmlFor="fc-front">Front (Question)</Label>
              <Textarea
                id="fc-front"
                value={frontMd}
                onChange={(e) => setFrontMd(e.target.value)}
                className="mt-1 min-h-[76px]"
              />
            </div>
            <div>
              <Label htmlFor="fc-back">Back (Answer)</Label>
              <Textarea
                id="fc-back"
                value={backMd}
                onChange={(e) => setBackMd(e.target.value)}
                className="mt-1 min-h-[76px]"
              />
            </div>
            <Button
              variant="outline"
              onClick={addManualCard}
              className="tap-spring w-full min-h-[44px]"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add card
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
