import { supabase } from "@/integrations/supabase/client";

export interface GeneratedCard {
  front: string;
  back: string;
}

function extractPuterText(res: unknown): string {
  if (typeof res === "string") return res;
  if (res && typeof res === "object") {
    const r = res as {
      message?: { content?: string | Array<{ text?: string }> };
      text?: string;
    };
    if (typeof r.text === "string") return r.text;
    if (typeof r.message?.content === "string") return r.message.content;
    if (Array.isArray(r.message?.content)) {
      return r.message.content.map((p) => p?.text || "").join("");
    }
  }
  return String(res ?? "");
}

async function guardWithServer(
  task: "solve" | "summarize" | "flashcards",
  subject: string,
  input: string,
): Promise<{ systemPrompt?: string }> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return {};

    const resp = await fetch("/api/ai/solve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ task, subject, input }),
    });

    if (!resp.ok) {
      const errBody = (await resp.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      if (resp.status === 400 || resp.status === 429) {
        throw new Error(errBody?.error?.message || "AI request blocked by server policy.");
      }
      return {};
    }

    const data = (await resp.json()) as { systemPrompt?: string };
    return { systemPrompt: data.systemPrompt };
  } catch (e) {
    if (e instanceof Error && /disallowed|cap|rate/i.test(e.message)) throw e;
    return {};
  }
}

export async function runPuterChat(
  task: "solve" | "summarize" | "flashcards",
  subject: string,
  input: string,
  fallbackSystemPrompt: string,
): Promise<string> {
  if (!window.puter?.ai?.chat) {
    throw new Error("Puter.js is still loading. Please wait a second and try again.");
  }

  const guard = await guardWithServer(task, subject, input);
  const sysPrompt = guard.systemPrompt || fallbackSystemPrompt;

  const res = await window.puter.ai.chat(
    [
      { role: "system", content: sysPrompt },
      { role: "user", content: input },
    ],
    { model: "gpt-4o-mini", stream: false },
  );
  return extractPuterText(res).trim();
}

export async function summarizeWithPuter(subject: string, noteBody: string): Promise<string> {
  return runPuterChat(
    "summarize",
    subject,
    noteBody.slice(0, 3800),
    `Summarize these ${subject} study notes into concise bullet points, key formulas ($...$ / $$...$$), and 3 quick self-check questions.`,
  );
}

export async function generateFlashcardsWithPuter(
  subject: string,
  topicOrNotes: string,
): Promise<GeneratedCard[]> {
  const raw = await runPuterChat(
    "flashcards",
    subject,
    topicOrNotes.slice(0, 3800),
    `Generate 5 study flashcards for ${subject}. Return ONLY a valid JSON array of objects with "front" and "back" markdown strings.`,
  );

  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  const parsed = JSON.parse(match ? match[0] : cleaned) as Array<{
    front?: unknown;
    back?: unknown;
  }>;

  if (!Array.isArray(parsed)) throw new Error("AI did not return a flashcard list.");

  return parsed
    .filter((c) => typeof c.front === "string" && typeof c.back === "string")
    .slice(0, 8)
    .map((c) => ({
      front: String(c.front).trim().slice(0, 400),
      back: String(c.back).trim().slice(0, 1200),
    }));
}
