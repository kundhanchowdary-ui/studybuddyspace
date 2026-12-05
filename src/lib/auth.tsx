import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { resetCsrfToken } from "@/lib/csrf";
import { clearOfflineStore } from "@/utils/offlineDb";

export type StudyPreferences = {
  targetExam?: string;
  dailyHours?: number;
  pomodoroPreset?: "classic" | "deep" | "quick";
  soundEnabled?: boolean;
  showLiveStatus?: boolean;
};

type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  class_level: string | null;
  board: string | null;
  stream_or_course: string | null;
  study_preferences: StudyPreferences | null;
  bio: string | null;
  xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  total_focus_minutes: number;
  onboarded: boolean;
};

type AuthCtx = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastActivityRef = useRef<number>(Date.now());
  const warnedIdleRef = useRef(false);

  const loadProfile = async (uid: string) => {
    const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
    setProfile(data as Profile | null);
  };

  useEffect(() => {
    // Set up listener FIRST
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) {
        // defer to avoid deadlock
        setTimeout(() => loadProfile(sess.user.id), 0);
      } else {
        setProfile(null);
      }
    });

    // THEN check existing session
    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) loadProfile(sess.user.id).finally(() => setLoading(false));
      else setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`profile-realtime-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new) {
            setProfile(payload.new as Profile);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user]);

  // 30-minute inactivity session idle timeout
  useEffect(() => {
    if (!user) return;
    const IDLE_WARN_MS = 28 * 60 * 1000;
    const IDLE_LOGOUT_MS = 30 * 60 * 1000;

    const bump = () => {
      lastActivityRef.current = Date.now();
      warnedIdleRef.current = false;
    };

    const events = ["pointerdown", "keydown", "scroll", "mousemove"] as const;
    for (const ev of events) {
      window.addEventListener(ev, bump, { passive: true });
    }

    const timer = window.setInterval(async () => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= IDLE_LOGOUT_MS) {
        await clearOfflineStore();
        resetCsrfToken();
        await supabase.auth.signOut();
        toast.info("Signed out after 30 minutes of inactivity to protect your account.");
      } else if (idleMs >= IDLE_WARN_MS && !warnedIdleRef.current) {
        warnedIdleRef.current = true;
        toast.warning("Session will auto-lock in 2 minutes due to inactivity.");
      }
    }, 30_000);

    return () => {
      window.clearInterval(timer);
      for (const ev of events) {
        window.removeEventListener(ev, bump);
      }
    };
  }, [user]);

  return (
    <Ctx.Provider
      value={{
        user,
        session,
        profile,
        loading,
        refreshProfile: async () => {
          if (user) await loadProfile(user.id);
        },
        signOut: async () => {
          await clearOfflineStore();
          resetCsrfToken();
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
