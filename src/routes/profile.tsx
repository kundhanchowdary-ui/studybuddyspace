import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Award,
  Camera,
  Check,
  Download,
  GraduationCap,
  LogOut,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ALLOWED_IMAGE_TYPES,
  BOARDS,
  CLASSES,
  MAX_IMAGE_BYTES,
  TARGET_EXAMS,
  TIMER_PRESETS,
  getClassCategory,
  getStreamsOrCoursesForClass,
  getSubjectTone,
  getSubjectsForCurriculum,
} from "@/config/study";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { usePomodoro } from "@/hooks/usePomodoro";
import { deleteAuthenticatedAccount } from "@/services/accountService";
import { idbGet } from "@/utils/offlineDb";
import { secureApiFetch } from "@/lib/csrf";
import { hasValidMagicBytes, sanitizePlainText, validatePasswordStrength } from "@/utils/sanitize";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
  head: () => ({
    meta: [
      { title: "Profile & Settings — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type SubjectRow = {
  subject: string;
  current_chapter: string;
};

function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { setPreset } = usePomodoro();
  const navigate = useNavigate();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"settings" | "account">("settings");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [showDelete, setShowDelete] = useState(false);

  // Security controls (Password Change + TOTP 2FA)
  const [newPassword, setNewPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);
  const [mfaFactors, setMfaFactors] = useState<Array<{ id: string; status: string }>>([]);
  const [enrollingMfa, setEnrollingMfa] = useState<{
    id: string;
    qrCode: string;
    secret: string;
    code: string;
  } | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [board, setBoard] = useState("");
  const [streamOrCourse, setStreamOrCourse] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [dailyHours, setDailyHours] = useState(3);
  const [pomodoroPreset, setPomodoroPreset] = useState<"classic" | "deep" | "quick">("classic");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showLiveStatus, setShowLiveStatus] = useState(true);

  const [selectedSubjects, setSelectedSubjects] = useState<SubjectRow[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name || "");
    setBio(profile.bio || "");
    setClassLevel(profile.class_level || "");
    setBoard(profile.board || "");
    setStreamOrCourse(profile.stream_or_course || "");
    const prefs = profile.study_preferences || {};
    setTargetExam(prefs.targetExam || "");
    setDailyHours(typeof prefs.dailyHours === "number" ? prefs.dailyHours : 3);
    setPomodoroPreset(prefs.pomodoroPreset || "classic");
    setSoundEnabled(prefs.soundEnabled ?? true);
    setShowLiveStatus(prefs.showLiveStatus ?? true);
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fetchSubjects = async () => {
      setLoadingSubjects(true);
      const { data } = await supabase
        .from("user_subjects")
        .select("subject, current_chapter")
        .eq("user_id", user.id);
      if (active) {
        setSelectedSubjects(
          (data || []).map((r) => ({
            subject: r.subject,
            current_chapter: r.current_chapter || "",
          })),
        );
        setLoadingSubjects(false);
      }
    };
    void fetchSubjects();

    const channel = supabase
      .channel(`profile-subjects-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_subjects",
          filter: `user_id=eq.${user.id}`,
        },
        () => void fetchSubjects(),
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    supabase.auth.mfa.listFactors().then(({ data }) => {
      setMfaFactors((data?.totp || []).map((f) => ({ id: f.id, status: f.status })));
    });
  }, [user]);

  if (!profile) {
    return (
      <AppShell>
        <div className="space-y-5 animate-pulse">
          <div className="h-9 w-56 rounded-xl bg-[var(--color-surface-elevated)]" />
          <div className="grid lg:grid-cols-[0.82fr_1.18fr] gap-5 sm:gap-6 lg:gap-8">
            <div className="h-80 rounded-2xl bg-[var(--color-surface-elevated)]" />
            <div className="h-[460px] rounded-2xl bg-[var(--color-surface-elevated)]" />
          </div>
        </div>
      </AppShell>
    );
  }
  const initials = profile.display_name.slice(0, 2).toUpperCase();
  const xpProgress = ((profile.xp % 100) / 100) * 100;

  const classCategory = getClassCategory(classLevel);
  const streamOrCourseOptions = getStreamsOrCoursesForClass(classLevel);
  const curriculumSubjects = getSubjectsForCurriculum(classLevel, streamOrCourse);
  const allDisplayedSubjects = Array.from(
    new Set([...curriculumSubjects, ...selectedSubjects.map((s) => s.subject)]),
  );

  const handleClassChange = (nextClass: string) => {
    setClassLevel(nextClass);
    const nextCat = getClassCategory(nextClass);
    const nextOptions = getStreamsOrCoursesForClass(nextClass);
    if (nextCat === "junior") {
      setStreamOrCourse("");
    } else if (streamOrCourse && !nextOptions.includes(streamOrCourse)) {
      setStreamOrCourse("");
    }
  };

  const toggleSubject = (subj: string) => {
    setSelectedSubjects((prev) =>
      prev.some((s) => s.subject === subj)
        ? prev.filter((s) => s.subject !== subj)
        : [...prev, { subject: subj, current_chapter: "" }],
    );
  };

  const addCustomSubject = () => {
    const clean = sanitizePlainText(customSubject, 60);
    if (!clean) return;
    if (!selectedSubjects.some((s) => s.subject.toLowerCase() === clean.toLowerCase())) {
      setSelectedSubjects((prev) => [...prev, { subject: clean, current_chapter: "" }]);
    }
    setCustomSubject("");
  };

  const updateChapter = (subj: string, chapter: string) => {
    setSelectedSubjects((prev) =>
      prev.map((s) => (s.subject === subj ? { ...s, current_chapter: chapter } : s)),
    );
  };

  const onUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      toast.error("Please select a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Avatar must be 6 MB or smaller.");
      return;
    }
    const validSig = await hasValidMagicBytes(file, "image");
    if (!validSig) {
      toast.error("File contents do not match a valid PNG, JPEG, or WebP signature.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
      const { error: profErr } = await supabase
        .from("profiles")
        .update({ avatar_url: pub.publicUrl })
        .eq("id", user.id);
      if (profErr) throw profErr;

      await refreshProfile();
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload avatar");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const removeAvatar = async () => {
    if (!user) return;
    setUploadingAvatar(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
      toast.success("Avatar removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove avatar");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveSettings = async () => {
    if (!user) return;
    const cleanName = sanitizePlainText(displayName, 60);
    if (!cleanName) {
      toast.error("Display name cannot be empty.");
      return;
    }
    if (streamOrCourseOptions.length > 0 && !streamOrCourse) {
      toast.error(
        classCategory === "senior"
          ? "Select your Class 11/12 stream."
          : "Select your college course / branch.",
      );
      return;
    }
    if (selectedSubjects.length === 0) {
      toast.error("Select at least one subject.");
      return;
    }

    setSaving(true);
    try {
      const { error: pErr } = await supabase
        .from("profiles")
        .update({
          display_name: cleanName,
          bio: sanitizePlainText(bio, 240) || null,
          class_level: classLevel || null,
          board: board || null,
          stream_or_course: streamOrCourse || null,
          study_preferences: {
            targetExam: targetExam || "",
            dailyHours,
            pomodoroPreset,
            soundEnabled,
            showLiveStatus,
          },
          onboarded: true,
        })
        .eq("id", user.id);
      if (pErr) throw pErr;

      const { error: delErr } = await supabase
        .from("user_subjects")
        .delete()
        .eq("user_id", user.id);
      if (delErr) throw delErr;

      const { error: insErr } = await supabase.from("user_subjects").insert(
        selectedSubjects.map((s) => ({
          user_id: user.id,
          subject: s.subject,
          current_chapter: sanitizePlainText(s.current_chapter, 100) || null,
        })),
      );
      if (insErr) throw insErr;

      const matchedPreset = TIMER_PRESETS.find((p) => p.id === pomodoroPreset);
      if (matchedPreset) {
        setPreset(matchedPreset.focusMinutes, matchedPreset.breakMinutes);
      }

      await refreshProfile();
      toast.success("Settings saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save settings");
    } finally {
      setSaving(false);
    }
  };

  const exportWorkspace = async () => {
    const [notes, flashcards, planner] = await Promise.all([
      idbGet("sb_notes_v1"),
      idbGet("sb_flashcards_v1"),
      idbGet("sb_planner_blocks_v1"),
    ]);
    const bundle = {
      exportedAt: new Date().toISOString(),
      profile: {
        displayName: profile.display_name,
        classLevel: profile.class_level,
        streamOrCourse: profile.stream_or_course,
        board: profile.board,
        bio: profile.bio,
        preferences: profile.study_preferences,
        xp: profile.xp,
        streak: profile.current_streak,
      },
      subjects: selectedSubjects,
      notes: notes || [],
      flashcards: flashcards || [],
      planner: planner || [],
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studybuddy-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Workspace exported!");
  };

  const handleDeleteRequest = async () => {
    if (deleteConfirm !== "DELETE") {
      toast.error('Type "DELETE" to confirm account deletion.');
      return;
    }
    try {
      await deleteAuthenticatedAccount();
      await signOut();
      toast.success("Account permanently deleted and local data erased.");
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not complete account deletion.");
    }
  };

  const handlePasswordChange = async () => {
    const err = validatePasswordStrength(newPassword);
    if (err) {
      toast.error(err);
      return;
    }
    setChangingPass(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sign in again first.");
      const res = await secureApiFetch("/api/auth/password", {
        method: "POST",
        accessToken: token,
        body: JSON.stringify({ newPassword }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || "Failed to change password");
      setNewPassword("");
      toast.success("Password updated! All active sessions revoked — please sign in again.");
      await signOut();
      navigate({ to: "/auth" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Password update failed.");
    } finally {
      setChangingPass(false);
    }
  };

  const startMfaEnroll = async () => {
    setMfaBusy(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Study Buddy Authenticator",
      });
      if (error || !data) throw error || new Error("Could not start 2FA enrollment");
      setEnrollingMfa({
        id: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
        code: "",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to initialize 2FA");
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmMfaEnroll = async () => {
    if (!enrollingMfa || enrollingMfa.code.trim().length !== 6) {
      toast.error("Enter the 6-digit code shown in your authenticator app.");
      return;
    }
    setMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollingMfa.id,
        code: enrollingMfa.code.trim(),
      });
      if (error) throw error;
      setEnrollingMfa(null);
      const { data } = await supabase.auth.mfa.listFactors();
      setMfaFactors((data?.totp || []).map((f) => ({ id: f.id, status: f.status })));
      toast.success("Two-Factor Authentication enabled!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Verification code failed.");
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfaFactor = async (factorId: string) => {
    setMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      const { data } = await supabase.auth.mfa.listFactors();
      setMfaFactors((data?.totp || []).map((f) => ({ id: f.id, status: f.status })));
      toast.success("2FA removed.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove 2FA.");
    } finally {
      setMfaBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Profile & Settings
            <Settings className="w-5 h-5 text-[var(--color-text-secondary)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Personalize your class, stream or college course, subjects, and study cadence.
          </p>
        </div>
        <LiquidTabs
          ariaLabel="Profile view"
          value={tab}
          onChange={setTab}
          options={[
            { id: "settings", label: "Settings" },
            { id: "account", label: "Account" },
          ]}
        />
      </div>

      <div className="grid lg:grid-cols-[0.82fr_1.18fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        {/* Left: Live Profile Card + Avatar Upload */}
        <div className="space-y-5 animate-fade-up stagger-1">
          <div className="hig-card-elevated p-5 sm:p-6 text-center">
            <div className="relative w-24 h-24 mx-auto">
              <Avatar className="w-24 h-24 border border-[var(--color-border)]">
                <AvatarImage
                  src={profile.avatar_url || undefined}
                  alt={`${profile.display_name}'s avatar`}
                />
                <AvatarFallback className="bg-[var(--color-primary)] text-white text-2xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Upload profile photo"
                className="tap-spring absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[var(--color-primary)] text-white grid place-items-center border-2 border-white shadow-sm hover:bg-[var(--color-primary-hover)]"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={onUploadAvatar}
              />
            </div>

            <div className="flex items-center justify-center gap-2 mt-3">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="text-xs font-medium text-[var(--color-primary)] hover:underline min-h-[32px] px-2"
              >
                {uploadingAvatar ? "Uploading..." : "Change photo"}
              </button>
              {profile.avatar_url && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={removeAvatar}
                  className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] min-h-[32px] px-2"
                >
                  Remove
                </button>
              )}
            </div>

            <h2 className="text-xl font-bold mt-2">{profile.display_name}</h2>
            <div className="flex items-center justify-center gap-1.5 text-sm text-[var(--color-text-secondary)] mt-1 flex-wrap">
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {profile.class_level || "Student"}
                {profile.stream_or_course ? ` · ${profile.stream_or_course.split(" (")[0]}` : ""}
                {profile.board ? ` · ${profile.board}` : ""}
              </span>
            </div>
            {profile.bio && (
              <p className="text-xs text-[var(--color-text-secondary)] mt-2.5 max-w-xs mx-auto">
                {profile.bio}
              </p>
            )}

            <div className="mt-5 max-w-xs mx-auto">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-semibold">Level {profile.level}</span>
                <span className="font-mono text-[var(--color-text-secondary)]">
                  {profile.xp % 100}/100 XP
                </span>
              </div>
              <div className="h-2 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-full overflow-hidden">
                <div
                  className="h-full xp-bar-fill transition-all duration-500 rounded-full"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="hig-card p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold">Workspace Plan</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--accent-teal)]/12 text-[var(--accent-teal)] font-semibold">
                Free Forever
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mb-3">
              Puter.js AI hints, Focus sprints, Notes & PDFs, Flashcards, and Chapter Buddies run
              free with realtime sync.
            </p>
            <div className="grid sm:grid-cols-2 gap-2 text-xs text-[var(--color-text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[var(--color-success)]" /> Real-time sync enabled
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[var(--color-success)]" /> Daily target:{" "}
                {dailyHours}h
              </span>
            </div>
          </div>
        </div>

        {/* Right: Settings Form or Account Actions */}
        {tab === "settings" ? (
          <div className="hig-card-elevated p-5 sm:p-6 space-y-5 animate-fade-up stagger-2">
            <div>
              <h2 className="text-base font-semibold">Academic & Curriculum</h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Subjects automatically tailor to your selected class, stream, or college degree.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="settings-name">Display name</Label>
                <Input
                  id="settings-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={60}
                  className="mt-1.5 min-h-[44px]"
                />
              </div>

              <div>
                <Label htmlFor="settings-class">Class / Academic Level</Label>
                <select
                  id="settings-class"
                  value={classLevel}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                >
                  <option value="">Select class / year</option>
                  {CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="settings-board">Board / University</Label>
                <select
                  id="settings-board"
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                >
                  <option value="">Select board / university</option>
                  {BOARDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {streamOrCourseOptions.length > 0 && (
                <div className="sm:col-span-2">
                  <Label htmlFor="settings-stream">
                    {classCategory === "senior"
                      ? "Intermediate / 11th–12th Stream"
                      : "College Course / Branch"}
                  </Label>
                  <select
                    id="settings-stream"
                    value={streamOrCourse}
                    onChange={(e) => setStreamOrCourse(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                  >
                    <option value="">
                      {classCategory === "senior"
                        ? "Choose your stream (MPC, BiPC, MEC, Commerce, Arts...)"
                        : "Choose your course / branch (CSE, ECE, MBBS, B.Com...)"}
                    </option>
                    {streamOrCourseOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <Label htmlFor="settings-exam">Target Exam / Goal</Label>
                <select
                  id="settings-exam"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base"
                >
                  <option value="">Select primary goal</option>
                  {TARGET_EXAMS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="settings-hours">Daily Study Target ({dailyHours}h / day)</Label>
                <div className="mt-1.5 flex items-center gap-3 min-h-[44px] px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <input
                    id="settings-hours"
                    type="range"
                    min={1}
                    max={12}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="flex-1 accent-[var(--color-primary)]"
                  />
                  <span className="font-mono text-xs font-semibold w-8 text-right">
                    {dailyHours}h
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="settings-bio">Study focus note / bio (optional)</Label>
                <Textarea
                  id="settings-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={240}
                  placeholder="e.g. Aiming for 95%+ in Finals — revising Algorithms & Calculus daily"
                  className="mt-1.5 min-h-[72px] resize-none"
                />
              </div>
            </div>

            {/* Dynamic Curriculum Subjects */}
            <div className="space-y-3 pt-4 border-t border-[var(--color-border)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Label>
                    {classCategory === "junior"
                      ? `${classLevel} Subjects`
                      : streamOrCourse
                        ? `Subjects for ${streamOrCourse.split(" (")[0]}`
                        : "Your Subjects"}
                  </Label>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Tap to select subjects or add custom electives below.
                  </p>
                </div>
                <span className="text-xs font-mono text-[var(--color-text-secondary)] shrink-0">
                  {selectedSubjects.length} selected
                </span>
              </div>

              {loadingSubjects ? (
                <div className="h-20 rounded-xl bg-[var(--color-bg)] animate-pulse" />
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {allDisplayedSubjects.map((subj) => {
                      const active = selectedSubjects.some((s) => s.subject === subj);
                      const tone = getSubjectTone(subj);
                      return (
                        <button
                          type="button"
                          key={subj}
                          onClick={() => toggleSubject(subj)}
                          className={`tap-spring px-3.5 min-h-[40px] rounded-full text-xs font-medium border transition-colors ${
                            active
                              ? tone.badge
                              : "bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                          }`}
                        >
                          {active ? `✓ ${subj}` : subj}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Input
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomSubject();
                        }
                      }}
                      placeholder="Add another subject or elective..."
                      maxLength={60}
                      className="min-h-[44px]"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addCustomSubject}
                      className="tap-spring min-h-[44px] shrink-0"
                    >
                      <Plus className="w-4 h-4 mr-1" /> Add
                    </Button>
                  </div>

                  {selectedSubjects.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <div className="text-xs font-medium text-[var(--color-text-secondary)]">
                        Active chapter per subject (synced live to Dashboard)
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {selectedSubjects.map((item) => (
                          <div
                            key={item.subject}
                            className="p-3 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-1.5"
                          >
                            <Label
                              htmlFor={`chap-${item.subject}`}
                              className="text-xs font-semibold block truncate"
                            >
                              {item.subject}
                            </Label>
                            <Input
                              id={`chap-${item.subject}`}
                              value={item.current_chapter}
                              onChange={(e) => updateChapter(item.subject, e.target.value)}
                              placeholder="Current chapter..."
                              maxLength={100}
                              className="min-h-[40px] text-sm bg-[var(--color-surface)]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Focus & Privacy Preferences */}
            <div className="space-y-3 pt-4 border-t border-[var(--color-border)]">
              <Label>Focus Cadence & Workspace Preferences</Label>
              <div className="flex flex-wrap gap-2">
                {TIMER_PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPomodoroPreset(p.id)}
                    className={`tap-spring px-3.5 min-h-[40px] rounded-full text-xs font-medium border ${
                      pomodoroPreset === p.id
                        ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                        : "bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={soundEnabled}
                    onChange={(e) => setSoundEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[var(--color-primary)]"
                  />
                  <span>Play gentle chime when focus sprint completes</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)] cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={showLiveStatus}
                    onChange={(e) => setShowLiveStatus(e.target.checked)}
                    className="w-4 h-4 accent-[var(--color-primary)]"
                  />
                  <span>Show my live chapter signals in Chapter Buddies</span>
                </label>
              </div>
            </div>

            <Button
              disabled={saving}
              onClick={saveSettings}
              className="tap-spring w-full min-h-[46px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold"
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? "Saving changes..." : "Save settings"}
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5 animate-fade-up stagger-2">
            {/* Password & 2FA Security Controls */}
            <div className="hig-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" /> Security & 2FA
                </span>
                <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                  {mfaFactors.some((f) => f.status === "verified") ? "2FA Enabled" : "2FA Optional"}
                </span>
              </div>

              {mfaFactors.some((f) => f.status === "verified") ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs">
                  <span className="text-[var(--color-success)] font-semibold">
                    Authenticator App Active
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={mfaBusy}
                    onClick={() => {
                      const verified = mfaFactors.find((f) => f.status === "verified");
                      if (verified) void disableMfaFactor(verified.id);
                    }}
                  >
                    Disable 2FA
                  </Button>
                </div>
              ) : enrollingMfa ? (
                <div className="space-y-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Scan in your Authenticator app or enter secret:{" "}
                    <code className="font-mono text-[11px] select-all">{enrollingMfa.secret}</code>
                  </p>
                  <img
                    src={enrollingMfa.qrCode}
                    alt="TOTP 2FA QR Code"
                    className="w-36 h-36 rounded-lg border bg-white p-1"
                  />
                  <div className="flex gap-2">
                    <Input
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit code"
                      value={enrollingMfa.code}
                      onChange={(e) =>
                        setEnrollingMfa((prev) =>
                          prev ? { ...prev, code: e.target.value.replace(/\D/g, "") } : null,
                        )
                      }
                      className="min-h-[42px] font-mono"
                    />
                    <Button
                      type="button"
                      disabled={mfaBusy}
                      onClick={confirmMfaEnroll}
                      className="min-h-[42px]"
                    >
                      Verify
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={mfaBusy}
                  onClick={startMfaEnroll}
                  className="tap-spring w-full min-h-[42px] justify-start text-xs"
                >
                  Enable Authenticator 2FA (TOTP)
                </Button>
              )}

              <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                <Label htmlFor="change-pass" className="text-xs">
                  Change password (checks HIBP breaches & revokes other sessions)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="change-pass"
                    type="password"
                    placeholder="Strong new password (8+ chars, symbol)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="min-h-[42px]"
                  />
                  <Button
                    type="button"
                    disabled={changingPass}
                    onClick={handlePasswordChange}
                    className="min-h-[42px] shrink-0"
                  >
                    {changingPass ? "Saving..." : "Update"}
                  </Button>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              className="tap-spring w-full min-h-[46px] justify-start"
              onClick={async () => {
                await supabase.auth.signOut({ scope: "global" });
                await signOut();
                toast.success("Signed out across all devices.");
                navigate({ to: "/" });
              }}
            >
              <LogOut className="w-4 h-4 mr-3" /> Sign out all devices
            </Button>

            <Button
              variant="outline"
              className="tap-spring w-full min-h-[46px] justify-start"
              onClick={() => navigate({ to: "/badges" })}
            >
              <Award className="w-4 h-4 mr-3 text-[var(--accent-streak)]" /> View achievements
            </Button>
            <Button
              variant="outline"
              className="tap-spring w-full min-h-[46px] justify-start"
              onClick={exportWorkspace}
            >
              <Download className="w-4 h-4 mr-3 text-[var(--accent-teal)]" /> Export my data (JSON)
            </Button>
            <Button
              variant="outline"
              className="tap-spring w-full min-h-[46px] justify-start"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
            >
              <LogOut className="w-4 h-4 mr-3" /> Sign out ({user?.email || "Account"})
            </Button>
            <Button
              variant="outline"
              className="tap-spring w-full min-h-[46px] justify-start text-[var(--color-danger)] hover:text-[var(--color-danger)]"
              onClick={() => setShowDelete((v) => !v)}
            >
              <Trash2 className="w-4 h-4 mr-3" /> Delete account
            </Button>

            {showDelete && (
              <div className="hig-card p-4 mt-4 border-[var(--color-danger)]/40 space-y-3 animate-pop-spring">
                <Label htmlFor="delete-confirm">Type DELETE to confirm account erasure</Label>
                <Input
                  id="delete-confirm"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="min-h-[44px]"
                />
                <Button
                  onClick={handleDeleteRequest}
                  className="tap-spring w-full min-h-[44px] bg-[var(--color-danger)] text-white"
                >
                  Confirm account deletion
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
