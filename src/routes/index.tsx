import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  Hand,
  Sparkles,
} from "lucide-react";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Mascot } from "@/components/Mascot";
import { SiteFooter } from "@/components/SiteFooter";
import {
  COLLEGE_COURSES,
  SENIOR_STREAMS,
  SITE_URL,
  getSubjectsForCurriculum,
} from "@/config/study";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Study Buddy — Notes, PDFs, Planner & Socratic AI Hints" },
      {
        name: "description",
        content:
          "Calm all-in-one study workspace tailored to your class, stream, or college degree: Notes & PDFs, Weekly Calendar Planner, Puter.js AI hints, and Focus sprints.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: SITE_URL }],
  }),
});

type ShowcaseId = "notes" | "planner" | "solve" | "buddies";
type CurriculumTrack = "junior" | "senior" | "college";

const WORKFLOW_ROWS = [
  {
    step: "01",
    accent: "text-[var(--accent-teal)]",
    title: "Tailored to your exact syllabus",
    body: "Pick Class 9–10, Class 11–12 streams (MPC, BiPC, MEC, Commerce, Arts), or College degrees (CSE, ECE, MBBS, B.Com, etc.) and get matching subject workspaces automatically.",
  },
  {
    step: "02",
    accent: "text-[var(--accent-ai)]",
    title: "Notes, PDFs & Socratic AI hints in one workspace",
    body: "Write KaTeX Markdown notes, annotate 25 MB PDFs, crop tricky problems into Puter.js AI for progressive hints, and summarize chapters into flashcards in one click.",
  },
  {
    step: "03",
    accent: "text-[var(--accent-streak)]",
    title: "Weekly calendar planner wired to Focus sprints",
    body: "Schedule Mon–Sun study blocks across your week, launch Pomodoro sprints from any block, and sync live XP and streaks with peers tackling the same chapter.",
  },
];

function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<ShowcaseId>("notes");
  const [hintStep, setHintStep] = useState(1);
  const [demoBlocks, setDemoBlocks] = useState([
    { day: "Mon", subject: "Physics", title: "Rotational Motion PYQs", done: true },
    { day: "Tue", subject: "Maths", title: "Definite Integration Set", done: false },
    { day: "Wed", subject: "Chemistry", title: "GOC Mechanism Notes", done: false },
  ]);
  const [waved, setWaved] = useState(false);

  const [track, setTrack] = useState<CurriculumTrack>("senior");
  const [pickedOption, setPickedOption] = useState<string>(SENIOR_STREAMS[0]);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  const handleTrackChange = (next: CurriculumTrack) => {
    setTrack(next);
    if (next === "senior") setPickedOption(SENIOR_STREAMS[0]);
    else if (next === "college") setPickedOption(COLLEGE_COURSES[0]);
    else setPickedOption("");
  };

  const previewSubjects =
    track === "junior"
      ? getSubjectsForCurriculum("Class 10", null)
      : track === "senior"
        ? getSubjectsForCurriculum("Class 12", pickedOption)
        : getSubjectsForCurriculum("College Year 1", pickedOption);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur-md">
        <div className="px-4 sm:px-6 lg:px-10 h-16 max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 tap-spring min-h-[44px]">
            <span className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white font-bold text-xs grid place-items-center">
              SB
            </span>
            <span className="font-semibold text-base tracking-tight">Study Buddy</span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/about"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              About
            </Link>
            <Link
              to="/contact"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Contact
            </Link>
            <Link
              to="/auth"
              className="tap-spring inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              className="tap-spring inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-hover)]"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Editorial Light Studio Hero */}
        <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-16 lg:py-20 max-w-[1440px] mx-auto grid lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-14 items-center">
          <div className="space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--color-success)]" aria-hidden="true" />
              <span>Notes · PDFs · Calendar Planner · Puter.js AI</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12]">
              A calm study desk built around your syllabus.
            </h1>
            <p className="text-base sm:text-lg text-[var(--color-text-secondary)] max-w-2xl leading-relaxed">
              Organize Markdown notes and annotated PDFs together, arrange your week in a calendar
              grid, review SM-2 flashcards, and unblock doubts with progressive AI hints.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                to="/auth"
                className="tap-spring inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-hover)] shadow-sm"
              >
                Open free workspace
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="#curriculum-preview"
                className="tap-spring inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold hover:border-[var(--color-primary)]/40"
              >
                Explore subjects
              </a>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-xs text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[var(--color-success)]" /> Zero API keys needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[var(--color-success)]" /> Real-time sync & offline
                PWA
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[var(--color-success)]" /> School & College ready
              </span>
            </div>
          </div>

          {/* Interactive Live Workspace Sandbox */}
          <div className="studio-3d-card p-5 sm:p-7 space-y-5 animate-fade-up stagger-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Mascot size={52} float={false} />
                <div>
                  <div className="text-xs font-semibold text-[var(--color-primary)]">
                    Interactive Preview
                  </div>
                  <div className="text-sm font-semibold">Try the workflow</div>
                </div>
              </div>
              <LiquidTabs
                ariaLabel="Interactive tool preview"
                value={tab}
                onChange={setTab}
                className="w-full sm:w-auto"
                options={[
                  { id: "notes", label: "Notes & PDFs" },
                  { id: "planner", label: "Calendar" },
                  { id: "solve", label: "AI Hints" },
                  { id: "buddies", label: "Peers" },
                ]}
              />
            </div>

            <div
              key={tab}
              className="p-4 sm:p-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] space-y-3 animate-pop-spring"
            >
              {tab === "notes" && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-teal)]">
                      <FileText className="w-4 h-4" /> Rotational Motion · Sheet + PYQ.pdf
                    </span>
                    <span className="text-[11px] font-mono text-[var(--color-text-secondary)]">
                      24 MB local
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Highlight equations on attached PDFs, snip any diagram directly into the solver,
                    or generate 5 flashcards from your summary in one tap.
                  </p>
                  <div className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] font-mono text-xs text-[var(--color-text-primary)]">
                    I_sphere = (2/5)MR² · Parallel Axis: I = I_cm + Md²
                  </div>
                </>
              )}

              {tab === "planner" && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[var(--accent-streak)]">
                    Tap any study block to test completion:
                  </div>
                  {demoBlocks.map((blk, i) => (
                    <button
                      type="button"
                      key={blk.day}
                      onClick={() =>
                        setDemoBlocks((prev) =>
                          prev.map((item, idx) =>
                            idx === i ? { ...item, done: !item.done } : item,
                          ),
                        )
                      }
                      className="tap-spring w-full p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between gap-2 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            blk.done
                              ? "text-[var(--color-success)]"
                              : "text-[var(--color-text-secondary)]"
                          }`}
                        />
                        <span
                          className={`text-xs font-medium truncate ${
                            blk.done ? "line-through text-[var(--color-text-secondary)]" : ""
                          }`}
                        >
                          {blk.day}: {blk.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--color-primary)] font-semibold shrink-0">
                        {blk.subject}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {tab === "solve" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ai)]">
                      <Sparkles className="w-4 h-4" /> Projectile at 20 m/s, 30°
                    </span>
                    <button
                      type="button"
                      onClick={() => setHintStep((s) => (s >= 3 ? 1 : s + 1))}
                      className="tap-spring text-xs font-semibold text-[var(--color-primary)] hover:underline"
                    >
                      {hintStep < 3 ? `Next hint (${hintStep}/3)` : "Reset hints"}
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
                    <div className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)]">
                      <strong className="text-[var(--color-text-primary)]">Hint 1:</strong> Resolve
                      initial velocity vertically: v_y = u · sin(θ).
                    </div>
                    {hintStep >= 2 && (
                      <div className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] animate-fade-up">
                        <strong className="text-[var(--color-text-primary)]">Hint 2:</strong> At
                        maximum height, vertical velocity equals 0.
                      </div>
                    )}
                    {hintStep >= 3 && (
                      <div className="p-2.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] animate-fade-up">
                        <strong className="text-[var(--color-success)]">Result:</strong> H =
                        (20·0.5)² / (2·9.8) ≈ 5.1 m.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === "buddies" && (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        Aarav · Organic Chemistry (SN1 vs SN2)
                      </div>
                      <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                        Stuck on carbocation rearrangement
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWaved((w) => !w)}
                      className={`tap-spring px-3 min-h-[36px] rounded-full text-xs font-semibold inline-flex items-center gap-1 border shrink-0 ${
                        waved
                          ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                          : "bg-[var(--color-bg)] border-[var(--color-border)]"
                      }`}
                    >
                      <Hand className="w-3.5 h-3.5" />
                      {waved ? "Waved!" : "Wave"}
                    </button>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Real-time peer struggle signals — zero webcams, zero social noise.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Interactive Curriculum & Stream Preview */}
        <section
          id="curriculum-preview"
          className="px-4 sm:px-6 lg:px-10 py-10 sm:py-14 border-t border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <div className="max-w-[1440px] mx-auto grid lg:grid-cols-[0.9fr_1.1fr] gap-8 items-start">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold">Adapts to your class, stream, or degree</h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Switch between Class 9–10, Class 11–12 streams, and College courses to preview your
                personalized subject list.
              </p>
              <LiquidTabs
                ariaLabel="Curriculum level"
                value={track}
                onChange={handleTrackChange}
                options={[
                  { id: "junior", label: "Class 9–10" },
                  { id: "senior", label: "Class 11–12" },
                  { id: "college", label: "College" },
                ]}
              />

              {track !== "junior" && (
                <div className="pt-1">
                  <label
                    htmlFor="landing-stream-pick"
                    className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                  >
                    {track === "senior" ? "Select Stream" : "Select College Course / Branch"}
                  </label>
                  <select
                    id="landing-stream-pick"
                    value={pickedOption}
                    onChange={(e) => setPickedOption(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  >
                    {(track === "senior" ? SENIOR_STREAMS : COLLEGE_COURSES).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="hig-card p-5 sm:p-6 bg-[var(--color-bg)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {track === "junior"
                    ? "Class 9 & 10 Subjects"
                    : pickedOption || "Selected Curriculum"}
                </span>
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Use in workspace <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {previewSubjects.map((subj) => (
                  <span
                    key={subj}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-primary)]"
                  >
                    {subj}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Workflow List */}
        <section className="px-4 sm:px-6 lg:px-10 py-12 sm:py-16 border-t border-[var(--color-border)]">
          <div className="max-w-[1440px] mx-auto">
            <h2 className="text-2xl font-bold mb-8">How a study session flows</h2>
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {WORKFLOW_ROWS.map((row) => (
                <div
                  key={row.step}
                  className="py-6 grid md:grid-cols-[80px_1fr_1.5fr] gap-3 md:gap-6 items-baseline"
                >
                  <span className={`font-mono text-xs font-semibold ${row.accent}`}>
                    {row.step}
                  </span>
                  <h3 className="text-base font-semibold">{row.title}</h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">{row.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* Transparent Free & Pro Renewal Disclosure */}
        <section className="px-4 sm:px-6 lg:px-10 py-10 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="max-w-[1440px] mx-auto grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-2">
              <h2 className="text-xl font-bold">Simple Free Workspace · Transparent Upgrades</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                Start completely free (`$0`) with unlimited syllabus customization, Notes &amp; PDF
                annotations, Weekly Planner, Pomodoro Focus, Code &amp; Block Lab, and Chapter
                Buddies. Optional Study Buddy Pro Cloud Vault (`₹99/mo` or `$4.99/mo`) renews
                monthly until canceled—cancel anytime inside Settings with zero lock-in. See{" "}
                <Link to="/refunds" className="text-[var(--color-primary)] underline">
                  Refund &amp; Cancellation Policy
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap md:justify-end gap-3">
              <Link
                to="/auth"
                className="tap-spring inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-hover)]"
              >
                Create free account ($0)
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
