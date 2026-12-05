import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { idbGet, idbSet } from "@/utils/offlineDb";
import type { NoteItem } from "@/routes/notes";
import { SITE_URL } from "@/config/study";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, ArrowLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export const Route = createFileRoute("/share/note/$slug")({
  component: SharedNotePage,
  head: ({ params }) => ({
    meta: [
      { title: `Shared Study Note (${params.slug}) — Study Buddy` },
      { name: "description", content: "Read-only shared chapter revision note on Study Buddy." },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/share/note/${params.slug}` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: "Shared Study Note",
          url: `${SITE_URL}/share/note/${params.slug}`,
        }),
      },
    ],
  }),
});

function SharedNotePage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState<NoteItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    idbGet<NoteItem[]>("sb_notes_v1").then((list) => {
      const found = (list || []).find((n) => n.isPublic && n.shareSlug === slug) || null;
      setNote(found);
      setLoading(false);
    });
  }, [slug]);

  const copyToWorkspace = async () => {
    if (!note) return;
    const list = (await idbGet<NoteItem[]>("sb_notes_v1")) || [];
    const copy: NoteItem = {
      ...note,
      id: crypto.randomUUID(),
      title: `${note.title} (Copy)`,
      isPublic: false,
      shareSlug: null,
      updatedAt: new Date().toISOString(),
    };
    await idbSet("sb_notes_v1", [copy, ...list]);
    toast.success("Copied to your Notes workspace!");
    navigate({ to: "/notes" });
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <header className="border-b border-[var(--color-border)] px-4 md:px-8 h-16 flex items-center justify-between max-w-4xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" /> Study Buddy
        </Link>
        {note && (
          <Button
            onClick={copyToWorkspace}
            className="min-h-[44px] bg-[var(--color-primary)] text-white"
          >
            <Copy className="w-4 h-4 mr-1.5" /> Copy to My Notes
          </Button>
        )}
      </header>

      <main id="main-content" className="px-4 md:px-8 py-8 max-w-3xl mx-auto">
        {loading ? (
          <div className="h-48 rounded-xl bg-[var(--color-border)] animate-pulse" />
        ) : !note ? (
          <div className="hig-card-elevated p-8 text-center">
            <h1 className="text-2xl font-bold mb-2">Shared note not available</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              This link may have been revoked or made private by its author.
            </p>
          </div>
        ) : (
          <article className="hig-card-elevated p-6 md:p-8 space-y-4">
            <div className="text-xs font-semibold text-[var(--color-primary)]">
              {note.subject} · {note.chapter}
            </div>
            <h1 className="text-3xl font-bold">{note.title}</h1>
            <div className="prose prose-sm max-w-none pt-2 border-t border-[var(--color-border)]">
              <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                {note.contentMd}
              </ReactMarkdown>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
