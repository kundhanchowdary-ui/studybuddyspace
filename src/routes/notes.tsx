import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  Crop,
  Download,
  Eraser,
  FileText,
  FileUp,
  Highlighter,
  Layers,
  Pen,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Paperclip,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ALLOWED_PDF_TYPES,
  MAX_PDF_BYTES,
  SUBJECTS,
  getSubjectTone,
  getSubjectsForCurriculum,
} from "@/config/study";
import { useAuth } from "@/lib/auth";
import { generateFlashcardsWithPuter, summarizeWithPuter } from "@/lib/ai";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { hasValidMagicBytes, sanitizePlainText } from "@/utils/sanitize";

const searchSchema = z.object({
  tab: z.enum(["notes", "pdfs"]).optional(),
});

export const Route = createFileRoute("/notes")({
  component: NotesPage,
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Notes & PDFs Workspace — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

export type NoteItem = {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  contentMd: string;
  tags: string[];
  attachedPdfIds?: string[];
  isPublic: boolean;
  shareSlug: string | null;
  updatedAt: string;
};

type PdfMeta = {
  id: string;
  title: string;
  subject: string;
  sizeBytes: number;
  url: string;
};

type PdfTool = "pen" | "highlight" | "snip" | "eraser";

function NotesPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { isOnline, queueAction } = useOfflineSync();

  const [workspaceTab, setWorkspaceTab] = useState<"notes" | "pdfs">(
    search.tab === "pdfs" ? "pdfs" : "notes",
  );

  // Notes state
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiBusy, setAiBusy] = useState<"summarize" | "flashcards" | null>(null);
  const [inlinePdfId, setInlinePdfId] = useState<string | null>(null);
  const attachNotePdfRef = useRef<HTMLInputElement>(null);

  // PDFs state
  const [pdfs, setPdfs] = useState<PdfMeta[]>([]);
  const [activePdfId, setActivePdfId] = useState<string | null>(null);
  const [pdfTool, setPdfTool] = useState<PdfTool>("highlight");
  const [drawing, setDrawing] = useState(false);
  const [snipBox, setSnipBox] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );
  const [snipOrigin, setSnipOrigin] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (search.tab === "pdfs" || search.tab === "notes") {
      setWorkspaceTab(search.tab);
    }
  }, [search.tab]);

  useEffect(() => {
    idbGet<NoteItem[]>("sb_notes_v1").then((saved) => {
      const list =
        saved && saved.length > 0
          ? saved
          : [
              {
                id: "starter-note-1",
                subject: "Physics",
                chapter: "Rotational Motion",
                title: "Moment of Inertia Quick Sheet",
                contentMd:
                  "## Key Formulas\n\n- Solid sphere: $I = \\frac{2}{5}MR^2$\n- Disc: $I = \\frac{1}{2}MR^2$\n\n> **Mistake Alert:** Always check axis of rotation (Parallel Axis Theorem: $I = I_{cm} + Md^2$).",
                tags: ["formula"],
                isPublic: false,
                shareSlug: null,
                updatedAt: new Date().toISOString(),
              },
            ];
      setNotes(list);
      setActiveId(list[0]?.id ?? null);
      setLoading(false);
    });

    idbGet<PdfMeta[]>("sb_pdfs_meta_v1").then((list) => {
      if (list) {
        setPdfs(list);
        setActivePdfId(list[0]?.id ?? null);
      }
    });
  }, []);

  const subjectChoices = useMemo(() => {
    const base = profile?.class_level
      ? getSubjectsForCurriculum(profile.class_level, profile.stream_or_course)
      : [...SUBJECTS];
    return Array.from(new Set([...base, ...SUBJECTS]));
  }, [profile?.class_level, profile?.stream_or_course]);

  const persistNotes = async (next: NoteItem[]) => {
    setNotes(next);
    await idbSet("sb_notes_v1", next);
  };

  const active = useMemo(() => notes.find((n) => n.id === activeId) || null, [notes, activeId]);
  const activePdf = useMemo(
    () => pdfs.find((p) => p.id === activePdfId) || null,
    [pdfs, activePdfId],
  );

  const filteredNotes = useMemo(() => {
    if (!query.trim()) return notes;
    const q = query.toLowerCase();
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.chapter.toLowerCase().includes(q),
    );
  }, [notes, query]);

  const createNote = async () => {
    const n: NoteItem = {
      id: crypto.randomUUID(),
      subject: subjectChoices[0] || SUBJECTS[0],
      chapter: "New Chapter",
      title: "Untitled Note",
      contentMd: "## Summary\n\nStart writing notes here. Use `$E=mc^2$` for math.",
      tags: [],
      isPublic: false,
      shareSlug: null,
      updatedAt: new Date().toISOString(),
    };
    await persistNotes([n, ...notes]);
    setActiveId(n.id);
    setWorkspaceTab("notes");
    setPreviewMode(false);
  };

  const updateActive = async (patch: Partial<NoteItem>) => {
    if (!active) return;
    const updated = { ...active, ...patch, updatedAt: new Date().toISOString() };
    await persistNotes(notes.map((n) => (n.id === active.id ? updated : n)));
    if (!isOnline) {
      await queueAction({
        kind: "note",
        label: `Sync note "${updated.title}"`,
        payload: { noteId: updated.id },
      });
    }
  };

  const deleteActiveNote = async () => {
    if (!active) return;
    const next = notes.filter((n) => n.id !== active.id);
    await persistNotes(next);
    setActiveId(next[0]?.id ?? null);
    toast.success("Note deleted.");
  };

  const toggleShare = async () => {
    if (!active) return;
    const slug = active.shareSlug || `note-${active.id.slice(0, 8)}`;
    await updateActive({ isPublic: !active.isPublic, shareSlug: slug });
    if (!active.isPublic && slug) {
      const url = `${window.location.origin}/share/note/${slug}`;
      await navigator.clipboard?.writeText(url).catch(() => {});
      toast.success("Public share link copied!");
    } else {
      toast.success("Public sharing disabled.");
    }
  };

  const exportMarkdown = () => {
    if (!active) return;
    const blob = new Blob([`# ${active.title}\n\n${active.contentMd}`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${active.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const aiSummarizeNote = async () => {
    if (!active || !active.contentMd.trim()) {
      toast.error("Write some notes first to summarize.");
      return;
    }
    setAiBusy("summarize");
    try {
      const summary = await summarizeWithPuter(active.subject, active.contentMd);
      await updateActive({
        contentMd: `${active.contentMd.trimEnd()}\n\n---\n\n## AI Summary\n\n${summary}`,
      });
      setPreviewMode(true);
      toast.success("Summary added via Puter.js!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to summarize");
    } finally {
      setAiBusy(null);
    }
  };

  const aiFlashcardsFromNote = async () => {
    if (!active || !active.contentMd.trim()) {
      toast.error("Write some notes first to generate flashcards.");
      return;
    }
    setAiBusy("flashcards");
    try {
      const generated = await generateFlashcardsWithPuter(
        active.subject,
        `${active.title}\n${active.contentMd}`,
      );
      if (generated.length === 0) {
        toast.error("No flashcards returned.");
        return;
      }
      const existing = (await idbGet<Array<Record<string, unknown>>>("sb_flashcards_v1")) || [];
      const created = generated.map((g) => ({
        id: crypto.randomUUID(),
        subject: active.subject,
        chapter: active.chapter || active.title,
        frontMd: g.front,
        backMd: g.back,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        nextReviewAt: new Date().toISOString(),
      }));
      await idbSet("sb_flashcards_v1", [...created, ...existing]);
      toast.success(`Created ${created.length} flashcards via Puter.js!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to generate flashcards");
    } finally {
      setAiBusy(null);
    }
  };

  const onAttachPdfToActiveNote = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !active) return;
    if (!ALLOWED_PDF_TYPES.includes(file.type as (typeof ALLOWED_PDF_TYPES)[number])) {
      toast.error("Only PDF files are allowed.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error("PDF exceeds the 25 MB limit.");
      return;
    }
    const valid = await hasValidMagicBytes(file, "pdf");
    if (!valid) {
      toast.error("Invalid PDF file header.");
      return;
    }

    const url = URL.createObjectURL(file);
    const meta: PdfMeta = {
      id: crypto.randomUUID(),
      title: file.name,
      subject: active.subject,
      sizeBytes: file.size,
      url,
    };
    const nextPdfs = [meta, ...pdfs];
    setPdfs(nextPdfs);
    await idbSet("sb_pdfs_meta_v1", nextPdfs);
    const currentIds = active.attachedPdfIds || [];
    await updateActive({ attachedPdfIds: [meta.id, ...currentIds] });
    setInlinePdfId(meta.id);
    toast.success(`Attached "${file.name}" to this note!`);
  };

  const unlinkPdfFromActiveNote = async (pdfId: string) => {
    if (!active) return;
    const nextIds = (active.attachedPdfIds || []).filter((id) => id !== pdfId);
    await updateActive({ attachedPdfIds: nextIds });
    if (inlinePdfId === pdfId) setInlinePdfId(null);
  };

  // PDF upload & canvas handlers
  const onUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_PDF_TYPES.includes(file.type as (typeof ALLOWED_PDF_TYPES)[number])) {
      toast.error("Only PDF files are allowed.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error("PDF exceeds the 25 MB limit.");
      return;
    }
    const valid = await hasValidMagicBytes(file, "pdf");
    if (!valid) {
      toast.error("Invalid PDF file header.");
      return;
    }

    const url = URL.createObjectURL(file);
    const meta: PdfMeta = {
      id: crypto.randomUUID(),
      title: file.name,
      subject: active?.subject || subjectChoices[0] || SUBJECTS[0],
      sizeBytes: file.size,
      url,
    };
    const next = [meta, ...pdfs];
    setPdfs(next);
    setActivePdfId(meta.id);
    setWorkspaceTab("pdfs");
    await idbSet("sb_pdfs_meta_v1", next);
    toast.success("PDF added to your Notes workspace!");
  };

  const deletePdf = async (id: string) => {
    const next = pdfs.filter((p) => p.id !== id);
    setPdfs(next);
    if (activePdfId === id) setActivePdfId(next[0]?.id ?? null);
    await idbSet("sb_pdfs_meta_v1", next);
    toast.success("PDF removed.");
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCoords(e);
    if (pdfTool === "snip") {
      setSnipOrigin(pt);
      setSnipBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
      return;
    }
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    setDrawing(true);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCoords(e);
    if (pdfTool === "snip" && snipOrigin) {
      setSnipBox({
        x: Math.min(snipOrigin.x, pt.x),
        y: Math.min(snipOrigin.y, pt.y),
        w: Math.abs(pt.x - snipOrigin.x),
        h: Math.abs(pt.y - snipOrigin.y),
      });
      return;
    }
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    if (pdfTool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 18;
    } else if (pdfTool === "highlight") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 16;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2.5;
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    setDrawing(false);
    setSnipOrigin(null);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSnipBox(null);
  };

  const sendSnipToSolve = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !snipBox || snipBox.w < 10 || snipBox.h < 10) {
      toast.error("Drag a rectangle over the problem area first.");
      return;
    }
    const crop = document.createElement("canvas");
    crop.width = snipBox.w;
    crop.height = snipBox.h;
    const cctx = crop.getContext("2d");
    cctx?.drawImage(canvas, snipBox.x, snipBox.y, snipBox.w, snipBox.h, 0, 0, snipBox.w, snipBox.h);
    const dataUrl = crop.toDataURL("image/png");
    await idbSet("sb_pending_snip_v1", {
      imageData: dataUrl,
      subject: activePdf?.subject || active?.subject || "Physics",
    });
    setSnipBox(null);
    navigate({ to: "/solve" });
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Notes & PDFs
            <FileText className="w-6 h-6 text-[var(--accent-teal)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Chapter Markdown notes, AI summaries, and PDF annotation + Snip-to-Solve in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LiquidTabs
            ariaLabel="Notes or PDFs section"
            value={workspaceTab}
            onChange={setWorkspaceTab}
            options={[
              { id: "notes", label: `Notes (${notes.length})` },
              { id: "pdfs", label: `PDFs (${pdfs.length})` },
            ]}
          />
          {workspaceTab === "notes" ? (
            <Button
              onClick={createNote}
              className="tap-spring min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
            >
              <Plus className="w-4 h-4 mr-1.5" /> New Note
            </Button>
          ) : (
            <Button
              onClick={() => fileRef.current?.click()}
              className="tap-spring min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
            >
              <FileUp className="w-4 h-4 mr-1.5" /> Add PDF
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={onUploadPdf}
          />
        </div>
      </div>

      {workspaceTab === "notes" ? (
        <div className="grid lg:grid-cols-[280px_1fr] xl:grid-cols-[320px_1fr] gap-5 lg:gap-6 items-start animate-fade-up stagger-1">
          {/* Note Tree */}
          <aside className="hig-card p-3 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
              <label htmlFor="notes-search" className="sr-only">
                Search notes
              </label>
              <Input
                id="notes-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                className="pl-9 min-h-[44px]"
              />
            </div>

            {loading ? (
              <div className="space-y-2" aria-busy="true">
                <div className="h-12 rounded-lg bg-[var(--color-bg)] animate-pulse" />
                <div className="h-12 rounded-lg bg-[var(--color-bg)] animate-pulse" />
              </div>
            ) : filteredNotes.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)] p-3 text-center">
                No notes match.
              </p>
            ) : (
              <div className="space-y-1 max-h-[420px] overflow-y-auto">
                {filteredNotes.map((n) => (
                  <button
                    type="button"
                    key={n.id}
                    onClick={() => setActiveId(n.id)}
                    className={`tap-spring w-full text-left p-2.5 rounded-lg min-h-[44px] transition-colors ${
                      n.id === activeId
                        ? "bg-[var(--color-primary)] text-white"
                        : "hover:bg-[var(--color-bg)]"
                    }`}
                  >
                    <div className="text-sm font-semibold truncate">{n.title}</div>
                    <div
                      className={`text-[11px] truncate flex items-center gap-1.5 ${
                        n.id === activeId ? "text-white/85" : "text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {n.id !== activeId && (
                        <span
                          className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border ${getSubjectTone(n.subject).badge}`}
                        >
                          {n.subject}
                        </span>
                      )}
                      <span className="truncate">
                        {n.id === activeId ? `${n.subject} · ${n.chapter}` : n.chapter}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--color-border)]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileRef.current?.click()}
                className="tap-spring w-full min-h-[40px] text-xs"
              >
                <FileUp className="w-3.5 h-3.5 mr-1.5" /> Attach a PDF to workspace
              </Button>
            </div>
          </aside>

          {/* Active Markdown Editor */}
          {active ? (
            <div className="hig-card-elevated p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[var(--color-border)]">
                <div className="flex flex-wrap items-center gap-2">
                  <LiquidTabs
                    ariaLabel="Note editor mode"
                    value={previewMode ? "preview" : "edit"}
                    onChange={(m) => setPreviewMode(m === "preview")}
                    options={[
                      { id: "edit", label: "Edit" },
                      { id: "preview", label: "Preview" },
                    ]}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={toggleShare}
                    className="tap-spring min-h-[44px]"
                  >
                    <Share2 className="w-4 h-4 mr-1" /> {active.isPublic ? "Shared" : "Share"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={exportMarkdown}
                    className="tap-spring min-h-[44px]"
                  >
                    <Download className="w-4 h-4 mr-1" /> .md
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={aiBusy !== null}
                    onClick={aiSummarizeNote}
                    className="tap-spring min-h-[44px] border-[var(--accent-ai)]/30 hover:border-[var(--accent-ai)]/60"
                  >
                    <Sparkles className="w-4 h-4 mr-1 text-[var(--accent-ai)]" />
                    {aiBusy === "summarize" ? "Summarizing..." : "AI Summary"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={aiBusy !== null}
                    onClick={aiFlashcardsFromNote}
                    className="tap-spring min-h-[44px] border-[var(--accent-teal)]/30 hover:border-[var(--accent-teal)]/60"
                  >
                    <Layers className="w-4 h-4 mr-1 text-[var(--accent-teal)]" />
                    {aiBusy === "flashcards" ? "Making..." : "AI Cards"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => attachNotePdfRef.current?.click()}
                    className="tap-spring min-h-[44px]"
                  >
                    <Paperclip className="w-4 h-4 mr-1 text-[var(--accent-sky)]" />
                    Add PDF
                  </Button>
                  <input
                    ref={attachNotePdfRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={onAttachPdfToActiveNote}
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={deleteActiveNote}
                  aria-label="Delete note"
                  className="tap-spring min-h-[44px] min-w-[44px] text-[var(--color-danger)]"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="note-title">Title</Label>
                  <Input
                    id="note-title"
                    value={active.title}
                    onChange={(e) =>
                      void updateActive({
                        title: sanitizePlainText(e.target.value, 160) || "Untitled",
                      })
                    }
                    className="mt-1 min-h-[44px]"
                  />
                </div>
                <div>
                  <Label htmlFor="note-subject">Subject</Label>
                  <select
                    id="note-subject"
                    value={active.subject}
                    onChange={(e) => void updateActive({ subject: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                  >
                    {Array.from(new Set([active.subject, ...subjectChoices])).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="note-chapter">Chapter</Label>
                  <Input
                    id="note-chapter"
                    value={active.chapter}
                    onChange={(e) =>
                      void updateActive({ chapter: sanitizePlainText(e.target.value, 120) })
                    }
                    className="mt-1 min-h-[44px]"
                  />
                </div>
              </div>

              {previewMode ? (
                <div className="prose prose-sm max-w-none min-h-[280px] p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {active.contentMd}
                  </ReactMarkdown>
                </div>
              ) : (
                <div>
                  <Label htmlFor="note-body">Content (Markdown + LaTeX)</Label>
                  <Textarea
                    id="note-body"
                    value={active.contentMd}
                    onChange={(e) => void updateActive({ contentMd: e.target.value })}
                    className="mt-1 min-h-[280px] font-mono text-sm"
                  />
                </div>
              )}

              {/* PDFs Attached Directly to This Note */}
              <div className="pt-3 border-t border-[var(--color-border)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-text-secondary)] flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                    PDFs in this note ({(active.attachedPdfIds || []).length})
                  </span>
                  {pdfs.length > 0 && (
                    <select
                      aria-label="Link existing PDF to this note"
                      value=""
                      onChange={(e) => {
                        const chosen = e.target.value;
                        if (!chosen) return;
                        const current = active.attachedPdfIds || [];
                        if (!current.includes(chosen)) {
                          void updateActive({ attachedPdfIds: [chosen, ...current] });
                          setInlinePdfId(chosen);
                        }
                      }}
                      className="min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-xs"
                    >
                      <option value="">+ Link workspace PDF...</option>
                      {pdfs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {(active.attachedPdfIds || []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {(active.attachedPdfIds || []).map((pid) => {
                      const doc = pdfs.find((p) => p.id === pid);
                      if (!doc) return null;
                      const isOpen = inlinePdfId === doc.id;
                      return (
                        <div
                          key={doc.id}
                          className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full border text-xs font-medium ${
                            isOpen
                              ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                              : "bg-[var(--color-bg)] border-[var(--color-border)]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setInlinePdfId(isOpen ? null : doc.id)}
                            className="truncate max-w-[180px]"
                          >
                            {doc.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => void unlinkPdfFromActiveNote(doc.id)}
                            aria-label={`Remove ${doc.title} from note`}
                            className="opacity-75 hover:opacity-100"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {inlinePdfId &&
                  (() => {
                    const inlineDoc = pdfs.find((p) => p.id === inlinePdfId);
                    if (!inlineDoc) return null;
                    return (
                      <div className="rounded-xl border border-[var(--color-border)] overflow-hidden bg-white">
                        <div className="px-3 py-2 bg-[var(--color-bg)] border-b border-[var(--color-border)] flex items-center justify-between text-xs">
                          <span className="font-semibold truncate">{inlineDoc.title}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActivePdfId(inlineDoc.id);
                                setWorkspaceTab("pdfs");
                              }}
                              className="text-[var(--color-primary)] font-semibold hover:underline"
                            >
                              Annotate / Snip
                            </button>
                            <button
                              type="button"
                              onClick={() => setInlinePdfId(null)}
                              aria-label="Close inline PDF"
                              className="text-[var(--color-text-secondary)]"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <iframe
                          src={inlineDoc.url}
                          title={inlineDoc.title}
                          className="w-full h-[380px] border-0"
                        />
                      </div>
                    );
                  })()}
              </div>
            </div>
          ) : (
            <div className="hig-card p-10 text-center">
              <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                Create your first organized chapter note.
              </p>
              <Button
                onClick={createNote}
                className="min-h-[44px] bg-[var(--color-primary)] text-white"
              >
                Create note
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Merged PDFs & Annotation Tab */
        <div className="grid lg:grid-cols-[280px_1fr] xl:grid-cols-[320px_1fr] gap-5 lg:gap-6 items-start animate-fade-up stagger-1">
          <aside className="hig-card p-3 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Attached PDFs (up to 25 MB)
              </span>
            </div>
            {pdfs.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)] p-3 text-center">
                No PDFs uploaded yet.
              </p>
            ) : (
              <div className="space-y-1 max-h-[420px] overflow-y-auto">
                {pdfs.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1.5 p-2 rounded-lg min-h-[44px] ${
                      p.id === activePdfId
                        ? "bg-[var(--color-primary)] text-white"
                        : "hover:bg-[var(--color-bg)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActivePdfId(p.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-sm font-semibold truncate">{p.title}</div>
                      <div
                        className={`text-[11px] truncate ${
                          p.id === activePdfId
                            ? "text-white/85"
                            : "text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {(p.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deletePdf(p.id)}
                      aria-label={`Remove ${p.title}`}
                      className={`w-8 h-8 grid place-items-center rounded-md shrink-0 ${
                        p.id === activePdfId
                          ? "text-white/80 hover:text-white"
                          : "text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          <div className="space-y-4">
            {/* Annotation Tool Rail */}
            <div className="hig-card p-2.5 flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "highlight", label: "Highlight", icon: Highlighter },
                  { id: "pen", label: "Pen", icon: Pen },
                  { id: "eraser", label: "Eraser", icon: Eraser },
                  { id: "snip", label: "Snip-to-Solve", icon: Crop },
                ] as const
              ).map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setPdfTool(t.id)}
                  className={`tap-spring inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs font-semibold ${
                    pdfTool === t.id
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[var(--color-bg)] border border-[var(--color-border)]"
                  }`}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                </button>
              ))}

              {snipBox && snipBox.w > 10 && (
                <Button
                  size="sm"
                  onClick={sendSnipToSolve}
                  className="tap-spring min-h-[44px] bg-[var(--color-success)] text-white"
                >
                  <Sparkles className="w-4 h-4 mr-1" /> Ask AI Tutor
                </Button>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={clearCanvas}
                className="tap-spring sm:ml-auto min-h-[44px]"
              >
                <Trash2 className="w-4 h-4 mr-1" /> Clear ink
              </Button>
            </div>

            {!activePdf ? (
              <div className="hig-card p-8 sm:p-12 text-center space-y-3">
                <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
                  Upload a textbook chapter, PYQ paper, or worksheet PDF to highlight, write ink
                  notes, and crop problems into Socratic AI hints.
                </p>
                <Button
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  className="tap-spring min-h-[44px]"
                >
                  <FileUp className="w-4 h-4 mr-1.5" /> Choose PDF file
                </Button>
              </div>
            ) : (
              <div className="hig-card-elevated overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold truncate">{activePdf.title}</span>
                  <span className="text-[var(--color-text-secondary)] shrink-0">
                    {(activePdf.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <div className="relative w-full h-[55vh] min-h-[380px] lg:h-[640px] bg-white">
                  <iframe
                    src={activePdf.url}
                    title={activePdf.title}
                    className="w-full h-full border-0"
                  />
                  <canvas
                    ref={canvasRef}
                    width={960}
                    height={560}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    className={`absolute inset-0 w-full h-full touch-none ${
                      pdfTool === "snip" ? "cursor-crosshair" : "cursor-default"
                    }`}
                    aria-label="PDF ink annotation and snip canvas"
                  />
                  {snipBox && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute border-2 border-[var(--color-primary)] bg-[var(--color-primary)]/15"
                      style={{
                        left: snipBox.x,
                        top: snipBox.y,
                        width: snipBox.w,
                        height: snipBox.h,
                      }}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
