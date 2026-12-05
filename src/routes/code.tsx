import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  BookOpenCheck,
  Code2,
  Eraser,
  Play,
  Plus,
  Save,
  Share2,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { runPuterChat } from "@/lib/ai";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/code")({
  component: CodeLabPage,
  head: () => ({
    meta: [
      { title: "Code Practice & Block Lab — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type LabMode = "notebook" | "blocks" | "guide";
type CellKind = "code" | "markdown";
type Language = "python" | "javascript";

type NotebookCell = {
  id: string;
  kind: CellKind;
  source: string;
  output?: string;
  aiHint?: string;
};

type CodeNotebook = {
  id: string;
  title: string;
  subject: string;
  language: Language;
  cells: NotebookCell[];
  updatedAt: string;
};

type BlockType =
  | "start"
  | "set_var"
  | "change_var"
  | "create_list"
  | "repeat"
  | "for_range"
  | "if_cond"
  | "def_fn"
  | "call_fn"
  | "print";

type CodeBlock = {
  id: string;
  type: BlockType;
  param1: string;
  param2: string;
  nestedNote?: string;
};

const STORAGE_KEY = "sb_code_notebooks_v1";

const STARTER_TEMPLATES: Array<{
  label: string;
  language: Language;
  subject: string;
  title: string;
  cells: NotebookCell[];
}> = [
  {
    label: "Binary Search (Py)",
    language: "python",
    subject: "Data Structures & Algorithms",
    title: "B.Tech DSA — Binary Search",
    cells: [
      {
        id: "bs-md",
        kind: "markdown",
        source: "## Binary Search\nTime: $O(\\log n)$ · Space: $O(1)$ · Sorted array required.",
      },
      {
        id: "bs-code",
        kind: "code",
        source: `def binary_search(arr, target):\n    lo, hi = 0, len(arr) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n\nnums = [2, 5, 8, 12, 16, 23, 38, 56]\nprint("Target 23 at index:", binary_search(nums, 23))`,
      },
    ],
  },
  {
    label: "Quick Sort (Py)",
    language: "python",
    subject: "Algorithms",
    title: "Quick Sort & Complexity Demo",
    cells: [
      {
        id: "qs-code",
        kind: "code",
        source: `def quicksort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    mid = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quicksort(left) + mid + quicksort(right)\n\ndata = [34, 7, 23, 32, 5, 62]\nprint("Sorted:", quicksort(data))`,
      },
    ],
  },
  {
    label: "Recursion / DP (Py)",
    language: "python",
    subject: "Dynamic Programming",
    title: "Memoized Fibonacci (DP)",
    cells: [
      {
        id: "dp-code",
        kind: "code",
        source: `def fib(n, memo={}):\n    if n <= 1:\n        return n\n    if n not in memo:\n        memo[n] = fib(n - 1, memo) + fib(n - 2, memo)\n    return memo[n]\n\nprint([fib(i) for i in range(10)])`,
      },
    ],
  },
  {
    label: "Array / Promise Lab (JS)",
    language: "javascript",
    subject: "Web & JavaScript",
    title: "Modern JS Array & Map Lab",
    cells: [
      {
        id: "js-code",
        kind: "code",
        source: `const scores = [78, 92, 85, 64, 96];\nconst high = scores.filter(s => s >= 85);\nconst avg = scores.reduce((a, b) => a + b, 0) / scores.length;\nconsole.log("Top scores:", high);\nconsole.log("Average:", avg.toFixed(1));`,
      },
    ],
  },
];

const BLOCK_CATALOG: Array<{
  type: BlockType;
  category: string;
  label: string;
  tone: string;
  p1Label: string;
  p2Label?: string;
  defaultP1: string;
  defaultP2: string;
}> = [
  {
    type: "start",
    category: "Events",
    label: "When Program Starts",
    tone: "bg-[var(--accent-streak)]/15 border-[var(--accent-streak)]/40 text-[var(--accent-streak)]",
    p1Label: "Program name",
    defaultP1: "MyPracticeApp",
    defaultP2: "",
  },
  {
    type: "set_var",
    category: "Variables",
    label: "Set Variable",
    tone: "bg-[var(--accent-coral)]/12 border-[var(--accent-coral)]/35 text-[var(--accent-coral)]",
    p1Label: "Variable name",
    p2Label: "Value",
    defaultP1: "total",
    defaultP2: "0",
  },
  {
    type: "change_var",
    category: "Variables",
    label: "Change Variable By",
    tone: "bg-[var(--accent-coral)]/12 border-[var(--accent-coral)]/35 text-[var(--accent-coral)]",
    p1Label: "Variable name",
    p2Label: "Add value",
    defaultP1: "total",
    defaultP2: "i",
  },
  {
    type: "create_list",
    category: "Data / Lists",
    label: "Create List / Array",
    tone: "bg-[var(--accent-sky)]/12 border-[var(--accent-sky)]/35 text-[var(--accent-sky)]",
    p1Label: "List name",
    p2Label: "Comma items",
    defaultP1: "nums",
    defaultP2: "10, 20, 30, 40",
  },
  {
    type: "repeat",
    category: "Loops",
    label: "Repeat N Times (Print step)",
    tone: "bg-[var(--color-primary)]/12 border-[var(--color-primary)]/35 text-[var(--color-primary)]",
    p1Label: "Times (N)",
    p2Label: "Action expression",
    defaultP1: "5",
    defaultP2: "total += i",
  },
  {
    type: "for_range",
    category: "Loops",
    label: "For Each Item in List",
    tone: "bg-[var(--color-primary)]/12 border-[var(--color-primary)]/35 text-[var(--color-primary)]",
    p1Label: "List name",
    p2Label: "Action with item",
    defaultP1: "nums",
    defaultP2: "total += item",
  },
  {
    type: "if_cond",
    category: "Logic",
    label: "If Condition True",
    tone: "bg-[var(--accent-ai)]/12 border-[var(--accent-ai)]/35 text-[var(--accent-ai)]",
    p1Label: "Condition",
    p2Label: "Print / Message",
    defaultP1: "total > 50",
    defaultP2: '"Target reached!"',
  },
  {
    type: "def_fn",
    category: "Functions",
    label: "Define Function (Square)",
    tone: "bg-[var(--accent-teal)]/12 border-[var(--accent-teal)]/35 text-[var(--accent-teal)]",
    p1Label: "Function name",
    p2Label: "Return expr (arg x)",
    defaultP1: "square",
    defaultP2: "x * x",
  },
  {
    type: "call_fn",
    category: "Functions",
    label: "Call & Print Function",
    tone: "bg-[var(--accent-teal)]/12 border-[var(--accent-teal)]/35 text-[var(--accent-teal)]",
    p1Label: "Function name",
    p2Label: "Input argument",
    defaultP1: "square",
    defaultP2: "7",
  },
  {
    type: "print",
    category: "Output",
    label: "Print Output",
    tone: "bg-[var(--color-success)]/12 border-[var(--color-success)]/35 text-[var(--color-success)]",
    p1Label: "Label",
    p2Label: "Variable or value",
    defaultP1: '"Final Total:"',
    defaultP2: "total",
  },
];

function transpileBlocks(blocks: CodeBlock[], lang: Language): string {
  const lines: string[] = [];
  for (const b of blocks) {
    const p1 = b.param1.trim() || "x";
    const p2 = b.param2.trim() || "0";
    if (lang === "python") {
      switch (b.type) {
        case "start":
          lines.push(`# Program: ${p1}`);
          break;
        case "set_var":
          lines.push(`${p1} = ${p2}`);
          break;
        case "change_var":
          lines.push(`${p1} = ${p1} + (${p2})`);
          break;
        case "create_list":
          lines.push(`${p1} = [${p2}]`);
          break;
        case "repeat":
          lines.push(`for i in range(${p1}):`);
          lines.push(`    ${p2}`);
          break;
        case "for_range":
          lines.push(`for item in ${p1}:`);
          lines.push(`    ${p2}`);
          break;
        case "if_cond":
          lines.push(`if ${p1}:`);
          lines.push(`    print(${p2})`);
          break;
        case "def_fn":
          lines.push(`def ${p1}(x):`);
          lines.push(`    return ${p2}`);
          break;
        case "call_fn":
          lines.push(`print("${p1}(${p2}) =", ${p1}(${p2}))`);
          break;
        case "print":
          lines.push(`print(${p1}, ${p2})`);
          break;
      }
    } else {
      switch (b.type) {
        case "start":
          lines.push(`// Program: ${p1}`);
          break;
        case "set_var":
          lines.push(`let ${p1} = ${p2};`);
          break;
        case "change_var":
          lines.push(`${p1} = ${p1} + (${p2});`);
          break;
        case "create_list":
          lines.push(`const ${p1} = [${p2}];`);
          break;
        case "repeat":
          lines.push(`for (let i = 0; i < ${p1}; i++) {`);
          lines.push(`  ${p2};`);
          lines.push(`}`);
          break;
        case "for_range":
          lines.push(`for (const item of ${p1}) {`);
          lines.push(`  ${p2};`);
          lines.push(`}`);
          break;
        case "if_cond":
          lines.push(`if (${p1}) {`);
          lines.push(`  console.log(${p2});`);
          lines.push(`}`);
          break;
        case "def_fn":
          lines.push(`function ${p1}(x) {`);
          lines.push(`  return ${p2};`);
          lines.push(`}`);
          break;
        case "call_fn":
          lines.push(`console.log("${p1}(${p2}) =", ${p1}(${p2}));`);
          break;
        case "print":
          lines.push(`console.log(${p1}, ${p2});`);
          break;
      }
    }
  }
  return lines.join("\n");
}

let pyodidePromise: Promise<{
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (msg: string) => void }) => void;
  setStderr: (opts: { batched: (msg: string) => void }) => void;
}> | null = null;

async function getPyodideRuntime() {
  if (!pyodidePromise) {
    pyodidePromise = new Promise((resolve, reject) => {
      const win = window as unknown as {
        loadPyodide?: (opts: { indexURL: string }) => Promise<unknown>;
      };
      const boot = async () => {
        try {
          if (!win.loadPyodide) throw new Error("Pyodide loader unavailable");
          const py = await win.loadPyodide({
            indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
          });
          resolve(py as Awaited<NonNullable<typeof pyodidePromise>>);
        } catch (err) {
          pyodidePromise = null;
          reject(err);
        }
      };
      if (win.loadPyodide) {
        void boot();
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
      script.async = true;
      script.onload = () => void boot();
      script.onerror = () => {
        pyodidePromise = null;
        reject(new Error("Could not load Python WebAssembly runtime."));
      };
      document.head.appendChild(script);
    });
  }
  return pyodidePromise;
}

// Isolate user JavaScript inside an opaque null-origin sandboxed iframe
// (no allow-same-origin -> zero access to IndexedDB, localStorage, cookies, or /api/* endpoints)
function runJsInWorker(code: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      resolve("JavaScript execution is available only in browser mode.");
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";
    const execId = crypto.randomUUID();

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      iframe.remove();
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve("Execution timed out (> 3s). Check for infinite loops.");
    }, 3000);

    const onMessage = (ev: MessageEvent) => {
      if (ev.source !== iframe.contentWindow) return;
      const payload = ev.data as { execId?: string; out?: string } | null;
      if (!payload || payload.execId !== execId) return;
      cleanup();
      resolve(String(payload.out || ""));
    };

    window.addEventListener("message", onMessage);

    iframe.srcdoc = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';"></head><body><script>
      window.addEventListener('message', function(ev) {
        const msg = ev.data || {};
        if (msg.execId !== ${JSON.stringify(execId)}) return;
        const logs = [];
        const console = {
          log: function() { logs.push(Array.prototype.map.call(arguments, function(a){ try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } catch(e) { return String(a); } }).join(' ')); },
          error: function() { logs.push('ERR: ' + Array.prototype.map.call(arguments, String).join(' ')); },
          warn: function() { logs.push('WARN: ' + Array.prototype.map.call(arguments, String).join(' ')); }
        };
        try {
          const fn = new Function('console', String(msg.code || ''));
          const ret = fn(console);
          if (ret !== undefined) logs.push(String(ret));
          ev.source.postMessage({ execId: msg.execId, out: logs.join('\\n') || '(executed with no output)' }, '*');
        } catch (err) {
          ev.source.postMessage({ execId: msg.execId, out: 'Error: ' + ((err && err.message) ? err.message : String(err)) }, '*');
        }
      });
    ${"</scr"}ipt></body></html>`;

    iframe.onload = () => {
      iframe.contentWindow?.postMessage({ execId, code }, "*");
    };

    document.body.appendChild(iframe);
  });
}

async function executeCode(code: string, lang: Language): Promise<string> {
  if (lang === "javascript") return runJsInWorker(code);
  const py = await getPyodideRuntime();
  const lines: string[] = [];
  py.setStdout({ batched: (msg) => lines.push(msg) });
  py.setStderr({ batched: (msg) => lines.push(`ERR: ${msg}`) });
  const result = await py.runPythonAsync(code);
  if (result !== undefined && result !== null) lines.push(String(result));
  return lines.join("\n") || "(executed with no output)";
}

function CodeLabPage() {
  const { user } = useAuth();
  const [labMode, setLabMode] = useState<LabMode>("notebook");
  const [notebooks, setNotebooks] = useState<CodeNotebook[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [runningCellId, setRunningCellId] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [aiBusyId, setAiBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [rooms, setRooms] = useState<Array<{ id: string; name: string }>>([]);
  const [shareRoomId, setShareRoomId] = useState("");

  // Block Coding state
  const [blockLang, setBlockLang] = useState<Language>("python");
  const [blocks, setBlocks] = useState<CodeBlock[]>([
    { id: "b1", type: "start", param1: "SumListDemo", param2: "" },
    { id: "b2", type: "set_var", param1: "total", param2: "0" },
    { id: "b3", type: "create_list", param1: "nums", param2: "10, 20, 30, 40" },
    { id: "b4", type: "for_range", param1: "nums", param2: "total += item" },
    { id: "b5", type: "if_cond", param1: "total > 50", param2: '"Target reached!"' },
    { id: "b6", type: "print", param1: '"Final Sum:"', param2: "total" },
  ]);
  const [blockOutput, setBlockOutput] = useState<string>("");
  const [runningBlocks, setRunningBlocks] = useState(false);

  const defaultList: CodeNotebook[] = [
    {
      id: "starter-py-dsa",
      title: STARTER_TEMPLATES[0].title,
      subject: STARTER_TEMPLATES[0].subject,
      language: STARTER_TEMPLATES[0].language,
      cells: STARTER_TEMPLATES[0].cells,
      updatedAt: new Date().toISOString(),
    },
  ];

  useEffect(() => {
    idbGet<CodeNotebook[]>(STORAGE_KEY).then((local) => {
      const list = local && local.length > 0 ? local : defaultList;
      setNotebooks(list);
      setActiveId(list[0].id);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("code_notebooks")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          const remote: CodeNotebook[] = data.map((row) => ({
            id: row.id,
            title: row.title,
            subject: row.subject || "Computer Science",
            language: row.language as Language,
            cells: (Array.isArray(row.cells_json) ? row.cells_json : []) as NotebookCell[],
            updatedAt: row.updated_at,
          }));
          setNotebooks(remote);
          setActiveId(remote[0].id);
          void idbSet(STORAGE_KEY, remote);
        }
      });

    supabase
      .from("study_rooms")
      .select("id, title")
      .then(({ data }) => {
        if (data) {
          setRooms(data.map((r) => ({ id: r.id, name: r.title })));
          if (data[0]) setShareRoomId(data[0].id);
        }
      });
  }, [user]);

  const active = notebooks.find((n) => n.id === activeId) || notebooks[0] || null;
  const generatedBlockCode = useMemo(() => transpileBlocks(blocks, blockLang), [blocks, blockLang]);

  const persistLocal = async (next: CodeNotebook[]) => {
    setNotebooks(next);
    await idbSet(STORAGE_KEY, next);
  };

  const updateActive = async (patch: Partial<CodeNotebook>) => {
    if (!active) return;
    const updated = { ...active, ...patch, updatedAt: new Date().toISOString() };
    await persistLocal(notebooks.map((n) => (n.id === active.id ? updated : n)));
  };

  const createNotebook = async (tpl?: (typeof STARTER_TEMPLATES)[number]) => {
    const nb: CodeNotebook = {
      id: crypto.randomUUID(),
      title: tpl?.title || "Untitled Code Notebook",
      subject: tpl?.subject || "Computer Science",
      language: tpl?.language || "python",
      updatedAt: new Date().toISOString(),
      cells: tpl
        ? tpl.cells.map((c) => ({ ...c, id: crypto.randomUUID() }))
        : [{ id: crypto.randomUUID(), kind: "code", source: 'print("Hello Study Buddy Lab!")' }],
    };
    await persistLocal([nb, ...notebooks]);
    setActiveId(nb.id);
    setLabMode("notebook");
    toast.success(`Loaded "${nb.title}"`);
  };

  const deleteNotebook = async (nbId: string) => {
    if (!window.confirm("Delete this code notebook permanently?")) return;
    const remaining = notebooks.filter((n) => n.id !== nbId);
    const nextList = remaining.length > 0 ? remaining : defaultList;
    await persistLocal(nextList);
    if (activeId === nbId) setActiveId(nextList[0].id);

    if (user && /^[0-9a-f-]{36}$/i.test(nbId)) {
      await supabase.from("code_notebooks").delete().eq("id", nbId).eq("user_id", user.id);
    }
    toast.success("Notebook deleted.");
  };

  const saveToCloud = async () => {
    if (!user || !active) return;
    setSaving(true);
    try {
      const isUuid = /^[0-9a-f-]{36}$/i.test(active.id);
      const id = isUuid ? active.id : crypto.randomUUID();
      const { error } = await supabase.from("code_notebooks").upsert({
        id,
        user_id: user.id,
        title: sanitizePlainText(active.title, 160) || "Untitled Notebook",
        subject: sanitizePlainText(active.subject, 80) || "Computer Science",
        language: active.language,
        cells_json: active.cells,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      if (id !== active.id) {
        const renamed = notebooks.map((n) => (n.id === active.id ? { ...n, id } : n));
        await persistLocal(renamed);
        setActiveId(id);
      }
      toast.success("Notebook saved to Supabase!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save notebook");
    } finally {
      setSaving(false);
    }
  };

  const addCell = async (kind: CellKind) => {
    if (!active) return;
    const cell: NotebookCell = {
      id: crypto.randomUUID(),
      kind,
      source:
        kind === "markdown"
          ? "### Explanation\nWrite algorithm notes here..."
          : active.language === "python"
            ? "# Write Python 3 code here\n"
            : "// Write JavaScript code here\n",
    };
    await updateActive({ cells: [...active.cells, cell] });
  };

  const updateCell = async (cellId: string, patch: Partial<NotebookCell>) => {
    if (!active) return;
    await updateActive({
      cells: active.cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)),
    });
  };

  const moveCell = async (idx: number, dir: -1 | 1) => {
    if (!active) return;
    const target = idx + dir;
    if (target < 0 || target >= active.cells.length) return;
    const copy = [...active.cells];
    const [picked] = copy.splice(idx, 1);
    copy.splice(target, 0, picked);
    await updateActive({ cells: copy });
  };

  const removeCell = async (cellId: string) => {
    if (!active) return;
    await updateActive({ cells: active.cells.filter((c) => c.id !== cellId) });
  };

  const runCell = async (cell: NotebookCell) => {
    if (!active || cell.kind !== "code") return;
    setRunningCellId(cell.id);
    try {
      const out = await executeCode(cell.source, active.language);
      await updateCell(cell.id, { output: out });
    } catch (e) {
      await updateCell(cell.id, {
        output: `Error: ${e instanceof Error ? e.message : String(e)}`,
      });
    } finally {
      setRunningCellId(null);
    }
  };

  const runAllCells = async () => {
    if (!active) return;
    setRunningAll(true);
    try {
      const updatedCells: NotebookCell[] = [];
      for (const cell of active.cells) {
        if (cell.kind === "code") {
          try {
            const out = await executeCode(cell.source, active.language);
            updatedCells.push({ ...cell, output: out });
          } catch (e) {
            updatedCells.push({
              ...cell,
              output: `Error: ${e instanceof Error ? e.message : String(e)}`,
            });
          }
        } else {
          updatedCells.push(cell);
        }
      }
      await updateActive({ cells: updatedCells });
      toast.success("All code cells executed!");
    } finally {
      setRunningAll(false);
    }
  };

  const askAiAboutCell = async (cell: NotebookCell) => {
    if (!active) return;
    setAiBusyId(cell.id);
    try {
      const reply = await runPuterChat(
        "solve",
        active.subject,
        `Language: ${active.language}\nCode:\n${cell.source}\nOutput/Error:\n${cell.output || "none"}`,
        "You are a concise B.Tech coding mentor. Explain what this code does, check edge cases and time complexity, and point out any bugs.",
      );
      await updateCell(cell.id, { aiHint: reply });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI review failed");
    } finally {
      setAiBusyId(null);
    }
  };

  const shareToRoom = async () => {
    if (!user || !active || !shareRoomId) {
      toast.error("Join or create a Classroom / Group first.");
      return;
    }
    const snippet = active.cells
      .map((c) => (c.kind === "code" ? `\`\`\`${active.language}\n${c.source}\n\`\`\`` : c.source))
      .join("\n\n")
      .slice(0, 1900);

    const { error } = await supabase.from("room_resources").insert({
      room_id: shareRoomId,
      created_by: user.id,
      resource_type: "code",
      title: `${active.title} (${active.language})`,
      content_md: snippet,
    });
    if (error) toast.error(error.message);
    else toast.success("Notebook shared into Classroom / Group!");
  };

  // Block Coding Helpers
  const addBlock = (def: (typeof BLOCK_CATALOG)[number]) => {
    setBlocks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        type: def.type,
        param1: def.defaultP1,
        param2: def.defaultP2,
      },
    ]);
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setBlocks(copy);
  };

  const runBlockProgram = async () => {
    setRunningBlocks(true);
    try {
      const out = await executeCode(generatedBlockCode, blockLang);
      setBlockOutput(out);
    } catch (e) {
      setBlockOutput(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRunningBlocks(false);
    }
  };

  const openBlocksInNotebook = async () => {
    await createNotebook({
      label: "Block Program",
      language: blockLang,
      subject: "Block Coding Practice",
      title: `Block Program (${blockLang.toUpperCase()})`,
      cells: [
        {
          id: crypto.randomUUID(),
          kind: "markdown",
          source: "Generated automatically from Study Buddy Block Coding.",
        },
        {
          id: crypto.randomUUID(),
          kind: "code",
          source: generatedBlockCode,
        },
      ],
    });
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Code Practice & Block Lab
            <Code2 className="w-6 h-6 text-[var(--color-primary)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Colab-style Python 3 & JS notebooks, visual Block Coding, and a step-by-step Beginner
            Guide.
          </p>
        </div>

        <LiquidTabs
          ariaLabel="Code lab mode"
          value={labMode}
          onChange={setLabMode}
          options={[
            { id: "notebook", label: "Notebook" },
            { id: "blocks", label: "Block Coding" },
            { id: "guide", label: "Beginner Guide" },
          ]}
        />
      </div>

      {labMode === "guide" ? (
        <div className="grid lg:grid-cols-2 gap-5 animate-fade-up">
          <div className="studio-3d-card p-5 sm:p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-primary)]">
              <BookOpenCheck className="w-4 h-4" /> Step 1 — Understanding Colab Notebooks
            </div>
            <h2 className="text-lg font-bold">How Code Cells & Text Cells Work</h2>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Just like Google Colab, every notebook holds <strong>Code cells</strong> (which run
              Python 3 or JavaScript right inside your browser) and <strong>Markdown cells</strong>{" "}
              (for formulas, explanations, and complexity notes).
            </p>
            <ul className="space-y-2 text-xs text-[var(--color-text-secondary)] list-disc pl-4">
              <li>
                Tap <strong>Run</strong> on any cell (or <strong>Run All</strong>) to execute code
                immediately—zero installation needed.
              </li>
              <li>
                Python runs on real CPython WebAssembly (Pyodide); JavaScript runs in an isolated
                3-second Worker sandbox.
              </li>
              <li>
                Tap <strong>AI Review</strong> on any cell for complexity analysis & debugging hints
                via Puter.js.
              </li>
            </ul>
            <Button
              onClick={() => setLabMode("notebook")}
              className="tap-spring min-h-[44px] bg-[var(--color-primary)] text-white"
            >
              Open Notebook Editor
            </Button>
          </div>

          <div className="studio-3d-card p-5 sm:p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-ai)]">
              <Blocks className="w-4 h-4" /> Step 2 — Learning with Visual Block Coding
            </div>
            <h2 className="text-lg font-bold">Assemble Logic Before Memorizing Syntax</h2>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              New to coding? Switch to <strong>Block Coding</strong>, pick colorful blocks
              (Variables, Lists, Loops, If-Else, Functions, Print), watch them convert into clean
              Python or JavaScript live, and click <strong>Run Blocks</strong> to test output!
            </p>
            <Button
              variant="outline"
              onClick={() => setLabMode("blocks")}
              className="tap-spring min-h-[44px]"
            >
              Try Block Coding Now
            </Button>
          </div>

          <div className="studio-3d-card p-5 sm:p-6 space-y-3 lg:col-span-2">
            <h2 className="text-lg font-bold">B.Tech & DSA Practice Starters (1-Tap Load)</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  type="button"
                  key={tpl.label}
                  onClick={() => void createNotebook(tpl)}
                  className="studio-3d-tile p-4 text-left space-y-1.5"
                >
                  <div className="text-xs font-mono font-semibold text-[var(--color-primary)] uppercase">
                    {tpl.language}
                  </div>
                  <div className="text-sm font-semibold">{tpl.label}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">{tpl.subject}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : labMode === "blocks" ? (
        <div className="grid lg:grid-cols-[320px_1fr] gap-5 sm:gap-6 items-start animate-fade-up">
          {/* Block Palette */}
          <aside className="hig-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Block Palette</h2>
              <span className="text-[11px] text-[var(--color-text-secondary)]">Tap to add</span>
            </div>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {BLOCK_CATALOG.map((def) => (
                <button
                  type="button"
                  key={def.type}
                  onClick={() => addBlock(def)}
                  className={`tap-spring w-full text-left p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 min-h-[44px] ${def.tone}`}
                >
                  <div>
                    <div className="text-[10px] opacity-75 uppercase tracking-wider">
                      {def.category}
                    </div>
                    <div>{def.label}</div>
                  </div>
                  <Plus className="w-4 h-4 shrink-0" />
                </button>
              ))}
            </div>
          </aside>

          {/* Block Workspace + Live Code Output */}
          <div className="space-y-4">
            <div className="hig-card-elevated p-4 flex flex-wrap items-center justify-between gap-3">
              <LiquidTabs
                ariaLabel="Transpile blocks language"
                value={blockLang}
                onChange={setBlockLang}
                options={[
                  { id: "python", label: "Python 3" },
                  { id: "javascript", label: "JavaScript" },
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={runningBlocks}
                  onClick={runBlockProgram}
                  className="tap-spring min-h-[42px] bg-[var(--color-primary)] text-white"
                >
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  {runningBlocks ? "Running..." : "Run Blocks"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={openBlocksInNotebook}
                  className="tap-spring min-h-[42px]"
                >
                  Open in Colab Notebook
                </Button>
              </div>
            </div>

            <div className="grid xl:grid-cols-2 gap-4 items-start">
              {/* Visual Stack */}
              <div className="hig-card p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                    Program Stack ({blocks.length} blocks)
                  </span>
                  {blocks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBlocks([])}
                      className="text-xs text-[var(--color-danger)] hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {blocks.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-secondary)] py-8 text-center">
                    Tap blocks from the palette to build your program.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blocks.map((b, idx) => {
                      const def = BLOCK_CATALOG.find((c) => c.type === b.type) || BLOCK_CATALOG[0];
                      return (
                        <div key={b.id} className={`p-3 rounded-xl border space-y-2 ${def.tone}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{def.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, -1)}
                                aria-label="Move block up"
                                className="w-7 h-7 rounded bg-white/70 grid place-items-center text-[var(--color-text-primary)]"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, 1)}
                                aria-label="Move block down"
                                className="w-7 h-7 rounded bg-white/70 grid place-items-center text-[var(--color-text-primary)]"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setBlocks((prev) => prev.filter((item) => item.id !== b.id))
                                }
                                aria-label="Remove block"
                                className="w-7 h-7 rounded bg-white/70 grid place-items-center text-[var(--color-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2">
                            <Input
                              value={b.param1}
                              onChange={(e) =>
                                setBlocks((prev) =>
                                  prev.map((item) =>
                                    item.id === b.id ? { ...item, param1: e.target.value } : item,
                                  ),
                                )
                              }
                              aria-label={def.p1Label}
                              placeholder={def.p1Label}
                              className="min-h-[38px] bg-white text-[var(--color-text-primary)] text-xs font-mono"
                            />
                            {def.p2Label && (
                              <Input
                                value={b.param2}
                                onChange={(e) =>
                                  setBlocks((prev) =>
                                    prev.map((item) =>
                                      item.id === b.id ? { ...item, param2: e.target.value } : item,
                                    ),
                                  )
                                }
                                aria-label={def.p2Label}
                                placeholder={def.p2Label}
                                className="min-h-[38px] bg-white text-[var(--color-text-primary)] text-xs font-mono"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Live Transpiled Code + Console Output */}
              <div className="space-y-4">
                <div className="hig-card p-4 space-y-2">
                  <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
                    Generated {blockLang === "python" ? "Python 3" : "JavaScript"} Code
                  </div>
                  <pre className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                    {generatedBlockCode || "// Add blocks to generate code"}
                  </pre>
                </div>

                {blockOutput && (
                  <div className="hig-card p-4 space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5 text-[var(--accent-teal)]">
                      <Terminal className="w-3.5 h-3.5" /> Console Output
                    </div>
                    <pre className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] font-mono text-xs whitespace-pre-wrap">
                      {blockOutput}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Notebook (Colab) View */
        <div className="grid lg:grid-cols-[270px_1fr] gap-5 lg:gap-6 items-start animate-fade-up">
          <aside className="space-y-4">
            <div className="hig-card p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  Notebooks ({notebooks.length})
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void createNotebook()}
                  className="h-8 px-2 text-xs text-[var(--color-primary)]"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> New
                </Button>
              </div>
              <div className="space-y-1.5">
                {notebooks.map((nb) => {
                  const selected = nb.id === active?.id;
                  return (
                    <div
                      key={nb.id}
                      className={`flex items-center gap-1.5 p-2 rounded-xl border transition-colors ${
                        selected
                          ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                          : "bg-[var(--color-bg)] border-[var(--color-border)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(nb.id)}
                        className="flex-1 min-w-0 text-left px-1"
                      >
                        <div className="text-xs font-semibold truncate">{nb.title}</div>
                        <div
                          className={`text-[10px] truncate ${
                            selected ? "text-white/85" : "text-[var(--color-text-secondary)]"
                          }`}
                        >
                          {nb.language.toUpperCase()} · {nb.cells.length} cells
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteNotebook(nb.id)}
                        aria-label={`Delete notebook ${nb.title}`}
                        className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${
                          selected
                            ? "text-white/85 hover:bg-white/15"
                            : "text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Templates */}
            <div className="hig-card p-3 space-y-2">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)] px-1">
                Starter Templates
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    type="button"
                    key={tpl.label}
                    onClick={() => void createNotebook(tpl)}
                    className="tap-spring px-2.5 min-h-[32px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[11px] font-medium hover:border-[var(--color-primary)]/40"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {rooms.length > 0 && (
              <div className="hig-card p-3.5 space-y-2.5">
                <div className="text-xs font-semibold">Share notebook to Room / Group</div>
                <select
                  value={shareRoomId}
                  onChange={(e) => setShareRoomId(e.target.value)}
                  aria-label="Select room to share notebook"
                  className="w-full min-h-[40px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-xs"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={shareToRoom}
                  className="tap-spring w-full min-h-[40px] text-xs"
                >
                  <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share Code to Room
                </Button>
              </div>
            )}
          </aside>

          {active && (
            <div className="space-y-4">
              <div className="hig-card-elevated p-4 flex flex-wrap items-center justify-between gap-3">
                <Input
                  value={active.title}
                  onChange={(e) => void updateActive({ title: e.target.value })}
                  aria-label="Notebook title"
                  className="flex-1 min-w-[180px] min-h-[44px] font-semibold"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <LiquidTabs
                    ariaLabel="Code runtime language"
                    value={active.language}
                    onChange={(lang) => void updateActive({ language: lang })}
                    options={[
                      { id: "python", label: "Python 3" },
                      { id: "javascript", label: "JavaScript" },
                    ]}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={runningAll}
                    onClick={runAllCells}
                    className="tap-spring min-h-[42px]"
                  >
                    <Play className="w-3.5 h-3.5 mr-1 text-[var(--color-primary)]" />
                    {runningAll ? "Running..." : "Run All"}
                  </Button>
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={saveToCloud}
                    className="tap-spring min-h-[42px] bg-[var(--color-primary)] text-white"
                  >
                    <Save className="w-3.5 h-3.5 mr-1" /> {saving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>

              {active.cells.map((cell, idx) => (
                <div key={cell.id} className="hig-card overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-[var(--color-border)] bg-[var(--color-bg)] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[var(--color-text-secondary)]">
                      [{idx + 1}] {cell.kind === "code" ? active.language : "markdown"}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {cell.kind === "code" && (
                        <>
                          <Button
                            size="sm"
                            disabled={runningCellId === cell.id}
                            onClick={() => void runCell(cell)}
                            className="tap-spring min-h-[36px] bg-[var(--color-primary)] text-white"
                          >
                            <Play className="w-3.5 h-3.5 mr-1" />
                            {runningCellId === cell.id ? "Running..." : "Run"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={aiBusyId === cell.id}
                            onClick={() => void askAiAboutCell(cell)}
                            className="tap-spring min-h-[36px] border-[var(--accent-ai)]/30"
                          >
                            <Sparkles className="w-3.5 h-3.5 mr-1 text-[var(--accent-ai)]" />
                            {aiBusyId === cell.id ? "Analyzing..." : "AI Review"}
                          </Button>
                          {cell.output && (
                            <button
                              type="button"
                              onClick={() => void updateCell(cell.id, { output: undefined })}
                              aria-label="Clear output"
                              className="w-9 h-9 grid place-items-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void moveCell(idx, -1)}
                        aria-label="Move cell up"
                        className="w-8 h-8 grid place-items-center rounded-md text-[var(--color-text-secondary)]"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveCell(idx, 1)}
                        aria-label="Move cell down"
                        className="w-8 h-8 grid place-items-center rounded-md text-[var(--color-text-secondary)]"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeCell(cell.id)}
                        aria-label="Delete cell"
                        className="w-8 h-8 grid place-items-center rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <Textarea
                    value={cell.source}
                    onChange={(e) => void updateCell(cell.id, { source: e.target.value })}
                    className={`border-0 rounded-none min-h-[120px] resize-y focus-visible:ring-0 ${
                      cell.kind === "code" ? "font-mono text-sm" : "text-sm"
                    }`}
                  />

                  {cell.output && (
                    <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-bg)] font-mono text-xs whitespace-pre-wrap flex items-start gap-2">
                      <Terminal className="w-3.5 h-3.5 mt-0.5 text-[var(--accent-teal)] shrink-0" />
                      <div className="min-w-0 flex-1">{cell.output}</div>
                    </div>
                  )}

                  {cell.aiHint && (
                    <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--accent-ai)]/6 text-xs whitespace-pre-wrap">
                      <span className="font-semibold text-[var(--accent-ai)] block mb-1">
                        Puter.js AI Review
                      </span>
                      {cell.aiHint}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => void addCell("code")}
                  className="tap-spring min-h-[44px]"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Add Code Cell
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void addCell("markdown")}
                  className="tap-spring min-h-[44px]"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Add Text Cell
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
