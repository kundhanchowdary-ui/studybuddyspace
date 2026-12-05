import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  FolderGit2,
  Hand,
  Link2,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { LiquidTabs } from "@/components/LiquidTabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SUBJECTS, getSubjectTone, getSubjectsForCurriculum } from "@/config/study";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { sanitizePlainText } from "@/utils/sanitize";

export const Route = createFileRoute("/rooms")({
  component: RoomsPage,
  head: () => ({
    meta: [
      { title: "Classrooms & Study Groups — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type RoomType = "classroom" | "group";
type RoomFilter = "all" | "chat" | "works" | "resources" | "polls";

type StudyRoom = {
  id: string;
  title: string;
  description: string | null;
  room_type: string;
  subject: string;
  class_level: string | null;
  join_code: string;
  meeting_url: string | null;
  pinned_notice: string | null;
  created_by: string;
  created_at: string;
};

type RoomMember = {
  room_id: string;
  user_id: string;
  role: string;
  hand_raised?: boolean;
};

type RoomMessage = {
  id: string;
  room_id: string;
  user_id: string;
  message: string;
  message_type: "chat" | "question" | "announcement";
  created_at: string;
  profiles?: { display_name: string } | null;
};

type RoomResource = {
  id: string;
  room_id: string;
  created_by: string;
  resource_type: string;
  title: string;
  content_md: string | null;
  url: string | null;
  created_at: string;
  profiles?: { display_name: string } | null;
};

type RoomWork = {
  id: string;
  room_id: string;
  created_by: string;
  work_type: string;
  title: string;
  description: string | null;
  due_date: string | null;
  created_at: string;
};

type WorkProgress = {
  id: string;
  work_id: string;
  room_id: string;
  user_id: string;
  completed: boolean;
  progress_pct: number;
};

type RoomPoll = {
  id: string;
  room_id: string;
  question: string;
  options_json: unknown;
  is_open: boolean;
  created_at: string;
};

type PollVote = {
  poll_id: string;
  user_id: string;
  option_index: number;
};

function generateJoinCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(7);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function isSafeHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function RoomsPage() {
  const { user, profile } = useAuth();
  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [memberships, setMemberships] = useState<RoomMember[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<RoomType>("group");
  const [newSubject, setNewSubject] = useState<string>(SUBJECTS[0]);
  const [newDesc, setNewDesc] = useState("");
  const [newMeetUrl, setNewMeetUrl] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [busyRoom, setBusyRoom] = useState(false);

  const [roomTab, setRoomTab] = useState<RoomFilter>("all");
  const [resources, setResources] = useState<RoomResource[]>([]);
  const [works, setWorks] = useState<RoomWork[]>([]);
  const [progressRows, setProgressRows] = useState<WorkProgress[]>([]);
  const [polls, setPolls] = useState<RoomPoll[]>([]);
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [attendanceCount, setAttendanceCount] = useState(0);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [roomMembersCount, setRoomMembersCount] = useState(1);
  const [raisedHandsCount, setRaisedHandsCount] = useState(0);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [chatType, setChatType] = useState<"chat" | "question" | "announcement">("chat");
  const [sendingChat, setSendingChat] = useState(false);

  // Unified Composer: work/project or note/resource
  const [composeKind, setComposeKind] = useState<"note" | "resource" | "work" | "project">("note");
  const [itemTitle, setItemTitle] = useState("");
  const [itemContent, setItemContent] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [itemDue, setItemDue] = useState("");
  const [postingItem, setPostingItem] = useState(false);

  // Admin controls
  const [noticeDraft, setNoticeDraft] = useState("");
  const [meetDraft, setMeetDraft] = useState("");
  const [pollQuestion, setPollQuestion] = useState(
    "Topic check: are you following today's module?",
  );

  const subjectChoices = useMemo(() => {
    const base = profile?.class_level
      ? getSubjectsForCurriculum(profile.class_level, profile.stream_or_course)
      : [...SUBJECTS];
    return Array.from(new Set([...base, ...SUBJECTS]));
  }, [profile?.class_level, profile?.stream_or_course]);

  const fetchRooms = useCallback(async () => {
    if (!user) return;
    setLoadingRooms(true);
    try {
      const [roomsRes, memRes] = await Promise.all([
        supabase.from("study_rooms").select("*").order("created_at", { ascending: false }),
        supabase
          .from("study_room_members")
          .select("room_id, user_id, role, hand_raised")
          .eq("user_id", user.id),
      ]);
      const list = (roomsRes.data as StudyRoom[]) || [];
      setRooms(list);
      setMemberships((memRes.data as RoomMember[]) || []);
      setActiveRoomId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? null),
      );
    } finally {
      setLoadingRooms(false);
    }
  }, [user]);

  const fetchRoomDetails = useCallback(
    async (roomId: string) => {
      setLoadingDetails(true);
      try {
        const todayIso = new Date().toISOString().slice(0, 10);
        const [resRes, worksRes, progRes, pollsRes, votesRes, attRes, countRes, msgRes, handsRes] =
          await Promise.all([
            supabase
              .from("room_resources")
              .select("*, profiles(display_name)")
              .eq("room_id", roomId)
              .order("created_at", { ascending: false }),
            supabase
              .from("room_works")
              .select("*")
              .eq("room_id", roomId)
              .order("created_at", { ascending: false }),
            supabase.from("room_work_progress").select("*").eq("room_id", roomId),
            supabase
              .from("room_polls")
              .select("*")
              .eq("room_id", roomId)
              .order("created_at", { ascending: false }),
            supabase.from("room_poll_votes").select("poll_id, user_id, option_index"),
            supabase
              .from("room_attendance")
              .select("user_id")
              .eq("room_id", roomId)
              .eq("session_date", todayIso),
            supabase
              .from("study_room_members")
              .select("id", { count: "exact", head: true })
              .eq("room_id", roomId),
            supabase
              .from("room_messages")
              .select("*, profiles(display_name)")
              .eq("room_id", roomId)
              .order("created_at", { ascending: true })
              .limit(80),
            supabase
              .from("study_room_members")
              .select("user_id", { count: "exact", head: true })
              .eq("room_id", roomId)
              .eq("hand_raised", true),
          ]);

        setResources((resRes.data as RoomResource[]) || []);
        setWorks((worksRes.data as RoomWork[]) || []);
        setProgressRows((progRes.data as WorkProgress[]) || []);
        setPolls((pollsRes.data as RoomPoll[]) || []);
        setVotes((votesRes.data as PollVote[]) || []);
        setMessages((msgRes.data as RoomMessage[]) || []);
        setRaisedHandsCount(handsRes.count || 0);
        const attList = attRes.data || [];
        setAttendanceCount(attList.length);
        setCheckedInToday(Boolean(user && attList.some((a) => a.user_id === user.id)));
        setRoomMembersCount(countRes.count || 1);
      } finally {
        setLoadingDetails(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (!activeRoomId) {
      setResources([]);
      setWorks([]);
      setProgressRows([]);
      setPolls([]);
      setVotes([]);
      return;
    }
    void fetchRoomDetails(activeRoomId);

    const active = rooms.find((r) => r.id === activeRoomId);
    setNoticeDraft(active?.pinned_notice || "");
    setMeetDraft(active?.meeting_url || "");

    const ch = supabase
      .channel(`room-live-${activeRoomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_resources",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_works",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_work_progress",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_attendance",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_polls",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_poll_votes" },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "study_rooms", filter: `id=eq.${activeRoomId}` },
        () => void fetchRooms(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_messages",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => void fetchRoomDetails(activeRoomId),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "study_room_members",
          filter: `room_id=eq.${activeRoomId}`,
        },
        () => {
          void fetchRooms();
          void fetchRoomDetails(activeRoomId);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(ch);
    };
  }, [activeRoomId, fetchRoomDetails, fetchRooms, rooms]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId],
  );

  const isAdmin = useMemo(() => {
    if (!activeRoom || !user) return false;
    if (activeRoom.created_by === user.id) return true;
    return memberships.some((m) => m.room_id === activeRoom.id && m.role === "admin");
  }, [activeRoom, memberships, user]);

  // Calculate my completion across Works & Projects in this room
  const myCompletionPct = useMemo(() => {
    if (works.length === 0 || !user) return 0;
    const sum = works.reduce((acc, w) => {
      const mine = progressRows.find((p) => p.work_id === w.id && p.user_id === user.id);
      return acc + (mine?.progress_pct ?? 0);
    }, 0);
    return Math.round(sum / works.length);
  }, [works, progressRows, user]);

  const createRoom = async () => {
    if (!user) return;
    const cleanTitle = sanitizePlainText(newTitle, 100);
    if (cleanTitle.length < 2) {
      toast.error("Enter a classroom or group name.");
      return;
    }
    if (newMeetUrl.trim() && !isSafeHttpUrl(newMeetUrl)) {
      toast.error("Session link must start with https:// or http://");
      return;
    }
    setBusyRoom(true);
    try {
      const code = generateJoinCode();
      const { data, error } = await supabase
        .from("study_rooms")
        .insert({
          title: cleanTitle,
          description: sanitizePlainText(newDesc, 240) || null,
          room_type: newType,
          subject: newSubject,
          class_level: profile?.class_level || null,
          join_code: code,
          meeting_url: newMeetUrl.trim() || null,
          created_by: user.id,
        })
        .select("*")
        .single();
      if (error) throw error;

      setNewTitle("");
      setNewDesc("");
      setNewMeetUrl("");
      setShowCreate(false);
      await fetchRooms();
      if (data?.id) setActiveRoomId(data.id);
      toast.success(
        `${newType === "classroom" ? "Classroom" : "Combined Group"} created! Invite code: ${code}`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create room");
    } finally {
      setBusyRoom(false);
    }
  };

  const joinByCode = async () => {
    if (!joinCode.trim()) {
      toast.error("Enter an invite code.");
      return;
    }
    setBusyRoom(true);
    try {
      const { data, error } = await supabase.rpc("join_room_by_code", {
        p_code: joinCode.trim(),
      });
      if (error) throw error;
      setJoinCode("");
      await fetchRooms();
      if (typeof data === "string") setActiveRoomId(data);
      toast.success("Joined classroom / group!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid invite code");
    } finally {
      setBusyRoom(false);
    }
  };

  const deleteActiveRoom = async () => {
    if (!activeRoom || !isAdmin) return;
    if (
      !window.confirm(`Delete "${activeRoom.title}" and all its contents? This cannot be undone.`)
    ) {
      return;
    }
    const { error } = await supabase.from("study_rooms").delete().eq("id", activeRoom.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Deleted classroom / group.");
    setActiveRoomId(null);
    await fetchRooms();
  };

  const updateRoomMeta = async () => {
    if (!activeRoom || !isAdmin) return;
    if (meetDraft.trim() && !isSafeHttpUrl(meetDraft)) {
      toast.error("Live class link must be a valid http(s) URL.");
      return;
    }
    const { error } = await supabase
      .from("study_rooms")
      .update({
        pinned_notice: sanitizePlainText(noticeDraft, 300) || null,
        meeting_url: meetDraft.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeRoom.id);
    if (error) toast.error(error.message);
    else toast.success("Noticeboard & session link updated!");
  };

  const myHandRaised = useMemo(
    () => memberships.some((m) => m.room_id === activeRoom?.id && Boolean(m.hand_raised)),
    [memberships, activeRoom],
  );

  const toggleHandRaise = async () => {
    if (!user || !activeRoom) return;
    const nextVal = !myHandRaised;
    const { error } = await supabase
      .from("study_room_members")
      .update({ hand_raised: nextVal })
      .eq("room_id", activeRoom.id)
      .eq("user_id", user.id);
    if (error) toast.error(error.message);
    else {
      toast.success(nextVal ? "Hand raised for teacher / group!" : "Hand lowered.");
      await fetchRooms();
    }
  };

  const sendMessage = async () => {
    if (!user || !activeRoom) return;
    const clean = sanitizePlainText(chatDraft, 1500);
    if (!clean) return;
    setSendingChat(true);
    try {
      const { error } = await supabase.from("room_messages").insert({
        room_id: activeRoom.id,
        user_id: user.id,
        message: clean,
        message_type: chatType,
      });
      if (error) throw error;
      setChatDraft("");
      await fetchRoomDetails(activeRoom.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send message");
    } finally {
      setSendingChat(false);
    }
  };

  const deleteMessage = async (msgId: string) => {
    const { error } = await supabase.from("room_messages").delete().eq("id", msgId);
    if (error) toast.error(error.message);
  };

  const checkInAttendance = async () => {
    if (!user || !activeRoom || checkedInToday) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("room_attendance").insert({
      room_id: activeRoom.id,
      user_id: user.id,
      session_date: todayIso,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Checked in for today's study session!");
      void fetchRoomDetails(activeRoom.id);
    }
  };

  const postEntry = async () => {
    if (!user || !activeRoom) return;
    const cleanTitle = sanitizePlainText(itemTitle, 160);
    if (!cleanTitle) {
      toast.error("Enter a title.");
      return;
    }
    if (itemUrl.trim() && !isSafeHttpUrl(itemUrl)) {
      toast.error("URL must start with https:// or http://");
      return;
    }
    setPostingItem(true);
    try {
      if (composeKind === "work" || composeKind === "project") {
        const { data: createdWork, error } = await supabase
          .from("room_works")
          .insert({
            room_id: activeRoom.id,
            created_by: user.id,
            work_type: composeKind,
            title: cleanTitle,
            description: sanitizePlainText(itemContent, 2000) || null,
            due_date: itemDue || null,
          })
          .select("id")
          .single();
        if (error) throw error;
        if (createdWork?.id) {
          await supabase.from("room_work_progress").insert({
            work_id: createdWork.id,
            room_id: activeRoom.id,
            user_id: user.id,
            progress_pct: 0,
            completed: false,
          });
        }
      } else {
        const { error } = await supabase.from("room_resources").insert({
          room_id: activeRoom.id,
          created_by: user.id,
          resource_type: composeKind,
          title: cleanTitle,
          content_md: sanitizePlainText(itemContent, 2000) || null,
          url: itemUrl.trim() || null,
        });
        if (error) throw error;
      }

      setItemTitle("");
      setItemContent("");
      setItemUrl("");
      setItemDue("");
      await fetchRoomDetails(activeRoom.id);
      toast.success(`Added ${composeKind} to ${activeRoom.title}!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to post");
    } finally {
      setPostingItem(false);
    }
  };

  const setMyWorkProgress = async (workId: string, pct: number) => {
    if (!user || !activeRoom) return;
    const existing = progressRows.find((p) => p.work_id === workId && p.user_id === user.id);
    if (existing) {
      const { error } = await supabase
        .from("room_work_progress")
        .update({
          progress_pct: pct,
          completed: pct >= 100,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (error) toast.error(error.message);
    } else {
      const { error } = await supabase.from("room_work_progress").insert({
        work_id: workId,
        room_id: activeRoom.id,
        user_id: user.id,
        progress_pct: pct,
        completed: pct >= 100,
      });
      if (error) toast.error(error.message);
    }
  };

  const deleteWork = async (workId: string) => {
    const { error } = await supabase.from("room_works").delete().eq("id", workId);
    if (error) toast.error(error.message);
    else toast.success("Work removed.");
  };

  const deleteResource = async (resId: string) => {
    const { error } = await supabase.from("room_resources").delete().eq("id", resId);
    if (error) toast.error(error.message);
    else toast.success("Resource removed.");
  };

  const createPoll = async () => {
    if (!user || !activeRoom || !isAdmin) return;
    const cleanQ = sanitizePlainText(pollQuestion, 240);
    if (!cleanQ) return;
    const { error } = await supabase.from("room_polls").insert({
      room_id: activeRoom.id,
      created_by: user.id,
      question: cleanQ,
      options_json: ["Clear & Ready", "Need Examples", "Stuck — need help"],
    });
    if (error) toast.error(error.message);
    else toast.success("Poll posted!");
  };

  const castVote = async (pollId: string, idx: number) => {
    if (!user) return;
    const { error } = await supabase.from("room_poll_votes").upsert(
      {
        poll_id: pollId,
        user_id: user.id,
        option_index: idx,
      },
      { onConflict: "poll_id,user_id" },
    );
    if (error) toast.error(error.message);
  };

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            Classrooms & Groups
            <Users className="w-6 h-6 text-[var(--color-primary)]" aria-hidden="true" />
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Combined study rooms for shared notes, resources, works, projects, attendance & polls.
          </p>
        </div>
        <Button
          onClick={() => setShowCreate((v) => !v)}
          className="tap-spring min-h-[44px] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white"
        >
          <Plus className="w-4 h-4 mr-1.5" /> New Classroom / Group
        </Button>
      </div>

      <div className="grid lg:grid-cols-[310px_1fr] xl:grid-cols-[340px_1fr] gap-5 sm:gap-6 lg:gap-8 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4 animate-fade-up stagger-1">
          {showCreate && (
            <div className="hig-card-elevated p-4 space-y-3 animate-pop-spring">
              <h2 className="text-sm font-semibold">Create Classroom or Group</h2>
              <div className="grid grid-cols-2 gap-2">
                {(["group", "classroom"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setNewType(t)}
                    className={`tap-spring min-h-[40px] rounded-lg text-xs font-semibold border ${
                      newType === t
                        ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                        : "bg-[var(--color-bg)] border-[var(--color-border)]"
                    }`}
                  >
                    {t === "classroom" ? "Classroom" : "Combined Group"}
                  </button>
                ))}
              </div>
              <div>
                <Label htmlFor="room-title">Name</Label>
                <Input
                  id="room-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. CSE Sem 4 Combined Study"
                  maxLength={100}
                  className="mt-1 min-h-[44px]"
                />
              </div>
              <div>
                <Label htmlFor="room-subj">Subject</Label>
                <select
                  id="room-subj"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                >
                  {subjectChoices.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="room-desc">Goal / Description (optional)</Label>
                <Input
                  id="room-desc"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  maxLength={240}
                  className="mt-1 min-h-[44px]"
                />
              </div>
              <div>
                <Label htmlFor="room-live">Live Meet / Zoom Link (optional)</Label>
                <Input
                  id="room-live"
                  value={newMeetUrl}
                  onChange={(e) => setNewMeetUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="mt-1 min-h-[44px]"
                />
              </div>
              <Button
                disabled={busyRoom}
                onClick={createRoom}
                className="tap-spring w-full min-h-[44px] bg-[var(--color-primary)] text-white"
              >
                {busyRoom ? "Creating..." : "Create as Admin"}
              </Button>
            </div>
          )}

          <div className="hig-card p-3.5 space-y-2">
            <Label htmlFor="join-code" className="text-xs font-semibold">
              Join with invite code
            </Label>
            <div className="flex gap-2">
              <Input
                id="join-code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. A7K9P2Q"
                maxLength={12}
                className="min-h-[42px] font-mono uppercase"
              />
              <Button
                disabled={busyRoom}
                variant="outline"
                onClick={joinByCode}
                className="tap-spring min-h-[42px] shrink-0"
              >
                Join
              </Button>
            </div>
          </div>

          <div className="hig-card p-3 space-y-2">
            <div className="text-xs font-semibold text-[var(--color-text-secondary)] px-1">
              Your Classrooms & Groups ({rooms.length})
            </div>
            {loadingRooms ? (
              <div className="h-24 rounded-lg bg-[var(--color-bg)] animate-pulse" />
            ) : rooms.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)] p-4 text-center">
                No rooms yet. Create one or join with a friend’s invite code.
              </p>
            ) : (
              <div className="space-y-1.5">
                {rooms.map((r) => {
                  const selected = r.id === activeRoomId;
                  const mine = r.created_by === user?.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setActiveRoomId(r.id)}
                      className={`tap-spring w-full text-left p-3 rounded-xl min-h-[48px] border transition-colors ${
                        selected
                          ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                          : "bg-[var(--color-bg)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm truncate">{r.title}</span>
                        {mine && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                              selected
                                ? "bg-white/20 text-white"
                                : "bg-[var(--color-primary)]/12 text-[var(--color-primary)]"
                            }`}
                          >
                            Admin
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          selected ? "text-white/85" : "text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {r.room_type === "classroom" ? "Classroom" : "Group"} · {r.subject}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Active Room */}
        {loadingDetails &&
        activeRoom &&
        resources.length === 0 &&
        works.length === 0 &&
        messages.length === 0 ? (
          <div className="space-y-4">
            <div className="h-36 rounded-2xl bg-[var(--color-surface-elevated)] animate-pulse" />
            <div className="h-64 rounded-2xl bg-[var(--color-surface-elevated)] animate-pulse" />
          </div>
        ) : activeRoom ? (
          <div className="space-y-5 animate-fade-up stagger-2">
            <div className="hig-card-elevated p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${getSubjectTone(activeRoom.subject).badge}`}
                    >
                      {activeRoom.room_type === "classroom" ? "Classroom" : "Combined Group"} ·{" "}
                      {activeRoom.subject}
                    </span>
                    <span className="text-xs text-[var(--color-text-secondary)]">
                      {roomMembersCount} member{roomMembersCount === 1 ? "" : "s"}
                    </span>
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)]">
                        <ShieldCheck className="w-3.5 h-3.5" /> Admin
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold mt-2">{activeRoom.title}</h2>
                  {activeRoom.description && (
                    <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                      {activeRoom.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard?.writeText(activeRoom.join_code);
                      toast.success(`Invite code ${activeRoom.join_code} copied!`);
                    }}
                    className="tap-spring min-h-[40px] font-mono"
                  >
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                    {activeRoom.join_code}
                  </Button>
                  <Button
                    size="sm"
                    variant={checkedInToday ? "outline" : "default"}
                    disabled={checkedInToday}
                    onClick={checkInAttendance}
                    className={`tap-spring min-h-[40px] ${
                      checkedInToday ? "" : "bg-[var(--accent-teal)] text-white"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    {checkedInToday
                      ? `Present (${attendanceCount})`
                      : `Check-in (${attendanceCount})`}
                  </Button>
                  <Button
                    size="sm"
                    variant={myHandRaised ? "default" : "outline"}
                    onClick={() => void toggleHandRaise()}
                    className={`tap-spring min-h-[40px] ${
                      myHandRaised ? "bg-[var(--accent-streak)] text-white" : ""
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5 mr-1.5" />
                    {myHandRaised ? "Hand Raised" : "Raise Hand"}
                    {raisedHandsCount > 0 ? ` (${raisedHandsCount})` : ""}
                  </Button>
                  {activeRoom.meeting_url && isSafeHttpUrl(activeRoom.meeting_url) && (
                    <a
                      href={activeRoom.meeting_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap-spring inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-[var(--color-success)] text-white text-xs font-semibold"
                    >
                      <Video className="w-3.5 h-3.5" /> Live Class
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void deleteActiveRoom()}
                      aria-label="Delete classroom or group"
                      className="tap-spring min-h-[40px] text-[var(--color-danger)] border-[var(--color-danger)]/30"
                    >
                      <Trash2 className="w-4 h-4 mr-1" /> Delete
                    </Button>
                  )}
                </div>
              </div>

              {/* Combined Works & Projects Completion Bar */}
              <div className="p-3.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    My Works & Projects Completion ({works.length} total)
                  </span>
                  <span className="font-mono font-bold text-[var(--color-primary)]">
                    {myCompletionPct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden">
                  <div
                    className="h-full xp-bar-fill transition-all duration-500 rounded-full"
                    style={{ width: `${myCompletionPct}%` }}
                  />
                </div>
              </div>

              {activeRoom.pinned_notice && (
                <div className="p-3 rounded-xl bg-[var(--accent-streak)]/10 border border-[var(--accent-streak)]/25 flex items-start gap-2.5 text-xs">
                  <Megaphone className="w-4 h-4 text-[var(--accent-streak)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Pinned Notice</span>
                    <span className="text-[var(--color-text-secondary)]">
                      {activeRoom.pinned_notice}
                    </span>
                  </div>
                </div>
              )}

              {isAdmin && (
                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-[var(--color-primary)] py-1">
                    Admin Controls (Noticeboard & Live Session Link)
                  </summary>
                  <div className="mt-2.5 grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--color-border)]">
                    <Input
                      value={noticeDraft}
                      onChange={(e) => setNoticeDraft(e.target.value)}
                      placeholder="Pinned notice for members..."
                      maxLength={300}
                      className="min-h-[40px]"
                    />
                    <div className="flex gap-2">
                      <Input
                        value={meetDraft}
                        onChange={(e) => setMeetDraft(e.target.value)}
                        placeholder="https://meet.google.com/..."
                        className="min-h-[40px]"
                      />
                      <Button
                        size="sm"
                        onClick={updateRoomMeta}
                        className="min-h-[40px] bg-[var(--color-primary)] text-white shrink-0"
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                </details>
              )}
            </div>

            <div className="overflow-x-auto pb-1">
              <LiquidTabs
                ariaLabel="Room sections"
                value={roomTab}
                onChange={setRoomTab}
                options={[
                  { id: "all", label: "All" },
                  { id: "chat", label: `Chat (${messages.length})` },
                  { id: "works", label: `Works (${works.length})` },
                  { id: "resources", label: `Notes (${resources.length})` },
                  { id: "polls", label: `Polls (${polls.length})` },
                ]}
              />
            </div>

            {roomTab === "chat" ? (
              <div className="hig-card p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--color-border)]">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--color-primary)]" />
                    Live Classroom & Group Chat
                  </h3>
                  <span className="text-[11px] font-mono text-[var(--color-success)]">
                    ● Realtime
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-secondary)] py-8 text-center">
                      No messages yet. Start a study discussion or ask a chapter doubt!
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.user_id === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-xl border text-sm space-y-1 ${
                            m.message_type === "announcement"
                              ? "bg-[var(--accent-streak)]/10 border-[var(--accent-streak)]/30"
                              : m.message_type === "question"
                                ? "bg-[var(--accent-ai)]/8 border-[var(--accent-ai)]/25"
                                : mine
                                  ? "bg-[var(--color-primary)]/8 border-[var(--color-primary)]/25"
                                  : "bg-[var(--color-bg)] border-[var(--color-border)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">
                                {m.profiles?.display_name || "Member"}
                              </span>
                              {m.message_type !== "chat" && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase bg-white/80 border border-[var(--color-border)]">
                                  {m.message_type}
                                </span>
                              )}
                            </div>
                            {(mine || isAdmin) && (
                              <button
                                type="button"
                                onClick={() => void deleteMessage(m.id)}
                                aria-label="Delete message"
                                className="text-[var(--color-text-secondary)] hover:text-[var(--color-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{m.message}</p>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(["chat", "question", "announcement"] as const)
                      .filter((t) => t !== "announcement" || isAdmin)
                      .map((t) => (
                        <button
                          type="button"
                          key={t}
                          onClick={() => setChatType(t)}
                          className={`px-2.5 min-h-[30px] rounded-full text-[11px] font-semibold border capitalize ${
                            chatType === t
                              ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                              : "bg-[var(--color-bg)] border-[var(--color-border)]"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void sendMessage();
                        }
                      }}
                      placeholder="Write a message or question..."
                      maxLength={1500}
                      className="min-h-[44px]"
                    />
                    <Button
                      disabled={sendingChat || !chatDraft.trim()}
                      onClick={sendMessage}
                      className="tap-spring min-h-[44px] bg-[var(--color-primary)] text-white shrink-0"
                    >
                      <Send className="w-4 h-4 mr-1" /> Send
                    </Button>
                  </div>
                </div>
              </div>
            ) : roomTab === "polls" ? (
              <div className="space-y-4">
                {isAdmin && (
                  <div className="hig-card p-4 space-y-2.5">
                    <h3 className="text-sm font-semibold flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" />
                      Launch Attendance / Comprehension Check-in
                    </h3>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        maxLength={240}
                        className="min-h-[44px]"
                      />
                      <Button
                        onClick={createPoll}
                        className="tap-spring min-h-[44px] bg-[var(--color-primary)] text-white shrink-0"
                      >
                        Post Poll
                      </Button>
                    </div>
                  </div>
                )}

                {polls.length === 0 ? (
                  <div className="hig-card p-8 text-center text-sm text-[var(--color-text-secondary)]">
                    No polls posted yet.
                  </div>
                ) : (
                  polls.map((poll) => {
                    const pVotes = votes.filter((v) => v.poll_id === poll.id);
                    const total = pVotes.length;
                    const myVote = pVotes.find((v) => v.user_id === user?.id)?.option_index;
                    const opts = Array.isArray(poll.options_json)
                      ? (poll.options_json as string[])
                      : [];
                    return (
                      <div key={poll.id} className="hig-card p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold">{poll.question}</h3>
                          <span className="text-xs font-mono text-[var(--color-text-secondary)]">
                            {total} vote{total === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {opts.map((opt, idx) => {
                            const count = pVotes.filter((v) => v.option_index === idx).length;
                            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                            const picked = myVote === idx;
                            return (
                              <button
                                type="button"
                                key={opt}
                                onClick={() => void castVote(poll.id, idx)}
                                className={`tap-spring w-full text-left p-2.5 rounded-lg border relative overflow-hidden ${
                                  picked
                                    ? "border-[var(--color-primary)]"
                                    : "border-[var(--color-border)] bg-[var(--color-bg)]"
                                }`}
                              >
                                <div
                                  className="absolute inset-y-0 left-0 bg-[var(--color-primary)]/10 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex items-center justify-between text-xs font-medium">
                                  <span>
                                    {picked ? "✓ " : ""}
                                    {opt}
                                  </span>
                                  <span className="font-mono">{pct}%</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <>
                {/* Composer */}
                <div className="hig-card p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Add to {activeRoom.title}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "note", label: "Note" },
                          { id: "resource", label: "Resource" },
                          { id: "work", label: "Work" },
                          { id: "project", label: "Project" },
                        ] as const
                      ).map((t) => (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() => setComposeKind(t.id)}
                          className={`tap-spring px-3 min-h-[34px] rounded-full text-xs font-semibold border ${
                            composeKind === t.id
                              ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                              : "bg-[var(--color-bg)] border-[var(--color-border)]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                      placeholder={`Title for ${composeKind}...`}
                      maxLength={160}
                      className="min-h-[44px]"
                    />
                    {composeKind === "work" || composeKind === "project" ? (
                      <Input
                        type="date"
                        aria-label="Due date"
                        value={itemDue}
                        onChange={(e) => setItemDue(e.target.value)}
                        className="min-h-[44px]"
                      />
                    ) : (
                      <Input
                        value={itemUrl}
                        onChange={(e) => setItemUrl(e.target.value)}
                        placeholder="Optional resource link (https://...)"
                        className="min-h-[44px]"
                      />
                    )}
                  </div>

                  <Textarea
                    value={itemContent}
                    onChange={(e) => setItemContent(e.target.value)}
                    placeholder="Details, study notes, syllabus instructions, or milestones..."
                    maxLength={2000}
                    className="min-h-[72px] resize-none"
                  />

                  <Button
                    disabled={postingItem}
                    onClick={postEntry}
                    className="tap-spring min-h-[44px] bg-[var(--color-primary)] text-white"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    {postingItem ? "Posting..." : `Add ${composeKind}`}
                  </Button>
                </div>

                {/* Works & Projects Section */}
                {(roomTab === "all" || roomTab === "works") && works.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                      Works & Projects
                    </h3>
                    {works.map((w) => {
                      const canDelete = w.created_by === user?.id || isAdmin;
                      const mine = progressRows.find(
                        (p) => p.work_id === w.id && p.user_id === user?.id,
                      );
                      const pct = mine?.progress_pct ?? 0;
                      return (
                        <article key={w.id} className="hig-card p-4 sm:p-5 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)]">
                                  <FolderGit2 className="w-3 h-3 text-[var(--accent-ai)]" />
                                  {w.work_type === "project" ? "Project" : "Work"}
                                </span>
                                {w.due_date && (
                                  <span className="text-xs font-mono text-[var(--accent-coral)]">
                                    Due {w.due_date}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-base font-semibold mt-1.5">{w.title}</h4>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void deleteWork(w.id)}
                                aria-label="Delete work"
                                className="tap-spring w-9 h-9 grid place-items-center rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {w.description && (
                            <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                              {w.description}
                            </p>
                          )}

                          <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[var(--color-text-secondary)]">
                                Your completion
                              </span>
                              <span className="font-mono font-semibold text-[var(--color-primary)]">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--color-primary)] transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {[0, 25, 50, 75, 100].map((val) => (
                                <button
                                  type="button"
                                  key={val}
                                  onClick={() => void setMyWorkProgress(w.id, val)}
                                  className={`tap-spring px-2.5 min-h-[30px] rounded-md text-[11px] font-mono font-semibold border ${
                                    pct === val
                                      ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                                      : "bg-[var(--color-bg)] border-[var(--color-border)]"
                                  }`}
                                >
                                  {val}%
                                </button>
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Notes & Resources Section */}
                {(roomTab === "all" || roomTab === "resources") && resources.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                      Shared Notes & Resources
                    </h3>
                    {resources.map((res) => {
                      const canDelete = res.created_by === user?.id || isAdmin;
                      return (
                        <article key={res.id} className="hig-card p-4 sm:p-5 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)]">
                                  {res.resource_type === "code" ? (
                                    <Code2 className="w-3 h-3 text-[var(--color-primary)]" />
                                  ) : res.resource_type === "resource" ? (
                                    <Link2 className="w-3 h-3 text-[var(--accent-sky)]" />
                                  ) : (
                                    <BookOpen className="w-3 h-3 text-[var(--accent-teal)]" />
                                  )}
                                  {res.resource_type}
                                </span>
                                <span className="text-xs text-[var(--color-text-secondary)]">
                                  {res.profiles?.display_name || "Member"}
                                </span>
                              </div>
                              <h4 className="text-base font-semibold mt-1.5">{res.title}</h4>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void deleteResource(res.id)}
                                aria-label="Delete resource"
                                className="tap-spring w-9 h-9 grid place-items-center rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {res.content_md && (
                            <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                              {res.content_md}
                            </p>
                          )}

                          {res.url && isSafeHttpUrl(res.url) && (
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Open shared resource
                            </a>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                {works.length === 0 && resources.length === 0 && (
                  <div className="hig-card p-8 text-center text-sm text-[var(--color-text-secondary)]">
                    Nothing posted in {activeRoom.title} yet. Add notes, works, resources, or
                    projects above.
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="hig-card p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-[var(--color-primary)] mx-auto" />
            <h2 className="text-base font-semibold">Select or create a Classroom / Study Group</h2>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
              Combine study resources, track works & projects with completion bars, and run live
              classroom polls.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
