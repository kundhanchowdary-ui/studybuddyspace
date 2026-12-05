import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { toast } from "sonner";

type PomodoroMode = "focus" | "break";

type PomodoroCtx = {
  mode: PomodoroMode;
  focusMinutes: number;
  breakMinutes: number;
  secs: number;
  running: boolean;
  subject: string;
  chapter: string;
  setSubject: (v: string) => void;
  setChapter: (v: string) => void;
  setPreset: (focusMin: number, breakMin: number) => void;
  switchMode: (m: PomodoroMode) => void;
  toggle: () => void;
  reset: () => void;
  startWithTopic: (subject: string, chapter: string, focusMin?: number) => void;
};

const PomodoroContext = createContext<PomodoroCtx | undefined>(undefined);

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { user, refreshProfile } = useAuth();
  const { isOnline, queueAction } = useOfflineSync();

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [mode, setMode] = useState<PomodoroMode>("focus");
  const [secs, setSecs] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleComplete = useCallback(async () => {
    setRunning(false);
    if (mode === "focus") {
      const xp = focusMinutes * 2;
      if (user) {
        if (!isOnline) {
          await queueAction({
            kind: "focus",
            label: `Focus Sprint: ${focusMinutes}m (${subject || "General"})`,
            payload: { subject, chapter, duration_minutes: focusMinutes, xp_earned: xp },
          });
          toast.success(`Focus complete! +${xp} XP queued for sync`);
        } else {
          const { error } = await supabase.from("focus_sessions").insert({
            user_id: user.id,
            subject: subject.trim().slice(0, 60) || null,
            chapter: chapter.trim().slice(0, 120) || null,
            duration_minutes: focusMinutes,
            xp_earned: xp,
          });
          if (!error) {
            await refreshProfile();
            await supabase
              .from("user_badges")
              .insert({ user_id: user.id, badge_code: "first_session" });
          }
          toast.success(`Focus complete! +${xp} XP earned`);
        }
      } else {
        toast.success("Focus sprint complete!");
      }
      setMode("break");
      setSecs(breakMinutes * 60);
    } else {
      toast.success("Break finished! Ready for the next sprint.");
      setMode("focus");
      setSecs(focusMinutes * 60);
    }
  }, [
    mode,
    focusMinutes,
    breakMinutes,
    user,
    isOnline,
    queueAction,
    subject,
    chapter,
    refreshProfile,
  ]);

  useEffect(() => {
    if (!running) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    tickRef.current = setInterval(() => {
      setSecs((prev) => {
        if (prev <= 1) {
          if (tickRef.current) clearInterval(tickRef.current);
          void handleComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running, handleComplete]);

  const switchMode = (m: PomodoroMode) => {
    setRunning(false);
    setMode(m);
    setSecs((m === "focus" ? focusMinutes : breakMinutes) * 60);
  };

  const setPreset = (focusMin: number, breakMin: number) => {
    setRunning(false);
    setFocusMinutes(focusMin);
    setBreakMinutes(breakMin);
    setMode("focus");
    setSecs(focusMin * 60);
  };

  const reset = () => {
    setRunning(false);
    setSecs((mode === "focus" ? focusMinutes : breakMinutes) * 60);
  };

  const startWithTopic = (subj: string, chap: string, focusMin = 25) => {
    setSubject(subj);
    setChapter(chap);
    setFocusMinutes(focusMin);
    setMode("focus");
    setSecs(focusMin * 60);
    setRunning(true);
  };

  return (
    <PomodoroContext.Provider
      value={{
        mode,
        focusMinutes,
        breakMinutes,
        secs,
        running,
        subject,
        chapter,
        setSubject,
        setChapter,
        setPreset,
        switchMode,
        toggle: () => setRunning((r) => !r),
        reset,
        startWithTopic,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
}

export function usePomodoro() {
  const ctx = useContext(PomodoroContext);
  if (!ctx) throw new Error("usePomodoro must be inside PomodoroProvider");
  return ctx;
}
