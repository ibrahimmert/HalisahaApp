"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import YouTube, { type YouTubeProps } from "react-youtube";
import { supabase } from "@/lib/supabase";
import { getVideoSource, type VideoSource } from "@/lib/video";

export type Player = {
  id: string;
  name: string;
  position: string;
  team_name: string;
};

export type Match = {
  id: string;
  title: string;
  youtube_video_id: string | null;
  date: string;
};

export type MatchEvent = {
  id: string;
  match_id: string;
  player_id: string;
  type: "Goal" | "Assist" | "Card";
  timestamp: string;
  player?: { name: string } | null;
};

type MatchPlayerRow = {
  id: string;
  match_id: string;
  player_id: string;
  player?: Player | null;
};

type YouTubePlayer = {
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  getCurrentTime: () => number;
};

const eventTypes = ["Goal", "Assist", "Card"] as const;

const getErrorMessage = (err: unknown) => {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object") {
    const maybeError = err as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
      code?: unknown;
    };
    return [maybeError.message, maybeError.details, maybeError.hint, maybeError.code]
      .filter(Boolean)
      .map(String)
      .join(" | ");
  }
  return "Operation failed.";
};

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");

export default function AdminPage() {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const directVideoRef = useRef<HTMLVideoElement | null>(null);
  const handlePlayerReady: YouTubeProps["onReady"] = (e) => {
    playerRef.current = e.target as YouTubePlayer;
  };

  const envOk =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const timestampToSeconds = (timestamp: string) => {
    const [mmRaw, ssRaw] = timestamp.split(":");
    const mm = Number(mmRaw);
    const ss = Number(ssRaw);
    if (!Number.isFinite(mm) || !Number.isFinite(ss)) return 0;
    return mm * 60 + ss;
  };

  const secondsToTimestamp = (seconds: number) => {
    const s = Math.max(0, Math.floor(seconds));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  };

  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [roster, setRoster] = useState<MatchPlayerRow[]>([]);
  const [rosterAvailable, setRosterAvailable] = useState(true);
  const [activeMatchId, setActiveMatchId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMsg, setAdminMsg] = useState("");

  const [playerName, setPlayerName] = useState("");
  const [playerPosition, setPlayerPosition] = useState("ST");
  const [playerTeam, setPlayerTeam] = useState("Team A");
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);

  const [matchTitle, setMatchTitle] = useState("");
  const [matchDate, setMatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [matchVideoUrl, setMatchVideoUrl] = useState("");
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  const [eventPlayerId, setEventPlayerId] = useState("");
  const [eventType, setEventType] = useState<(typeof eventTypes)[number]>("Goal");
  const [eventTimestamp, setEventTimestamp] = useState("00:00");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [rosterPlayerId, setRosterPlayerId] = useState("");

  const refreshData = async (matchIdOverride?: string) => {
    setLoadError("");
    setLoading(true);
    try {
      const [{ data: playersData, error: playersError }, { data: matchesData, error: matchesError }] =
        await Promise.all([
          supabase
            .from("players")
            .select("id,name,position,team_name")
            .order("created_at", { ascending: true }),
          supabase
            .from("matches")
            .select("id,title,youtube_video_id:video_url,date")
            .order("date", { ascending: false }),
        ]);

      if (playersError) throw playersError;
      if (matchesError) throw matchesError;

      const safePlayers = (playersData ?? []) as Player[];
      const safeMatches = (matchesData ?? []) as Match[];
      const requestedMatchId = matchIdOverride || activeMatchId;
      const nextMatchId =
        safeMatches.find((m) => m.id === requestedMatchId)?.id ?? safeMatches[0]?.id ?? "";

      setPlayers(safePlayers);
      setMatches(safeMatches);
      setActiveMatchId(nextMatchId);

      if (!nextMatchId) {
        setEvents([]);
        setRoster([]);
        return;
      }

      const [
        { data: eventsData, error: eventsError },
        { data: rosterData, error: rosterError },
      ] = await Promise.all([
        supabase
          .from("match_events")
          .select("id,match_id,player_id,type,timestamp,player:players!match_events_player_id_fkey(name)")
          .eq("match_id", nextMatchId)
          .order("timestamp", { ascending: true }),
        supabase
          .from("match_players")
          .select("id,match_id,player_id,player:players!match_players_player_id_fkey(id,name,position,team_name)")
          .eq("match_id", nextMatchId)
          .order("created_at", { ascending: true }),
      ]);

      if (eventsError) throw eventsError;
      setEvents((eventsData ?? []) as unknown as MatchEvent[]);
      if (rosterError) {
        setRosterAvailable(false);
        setRoster([]);
      } else {
        setRosterAvailable(true);
        setRoster((rosterData ?? []) as unknown as MatchPlayerRow[]);
      }
    } catch (err) {
      console.error("Failed to load admin data", err);
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => refreshData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeMatchId) return;
    void Promise.resolve().then(() => refreshData(activeMatchId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMatchId]);

  const activeMatch = useMemo(() => {
    const m = matches.find((x) => x.id === activeMatchId) ?? matches[0];
    return {
      id: m?.id ?? "",
      date: m?.date ?? "-",
      title: m?.title ?? "No match yet",
      videoSource: getVideoSource(m?.youtube_video_id),
    };
  }, [matches, activeMatchId]);

  const matchPlayers = useMemo(() => {
    if (rosterAvailable && roster.length > 0) {
      return roster
        .map((row) => row.player)
        .filter((player): player is Player => Boolean(player));
    }

    const playerIds = new Set(events.map((event) => event.player_id));
    return players.filter((player) => playerIds.has(player.id));
  }, [players, events, roster, rosterAvailable]);

  const eventPlayerOptions = rosterAvailable && roster.length > 0 ? matchPlayers : players;

  const availableRosterPlayers = useMemo(() => {
    const rosterPlayerIds = new Set(roster.map((row) => row.player_id));
    return players.filter((player) => !rosterPlayerIds.has(player.id));
  }, [players, roster]);

  const renderVideo = (source: VideoSource) => {
    if (source.kind === "youtube") {
      return (
        <YouTube
          videoId={source.videoId}
          className="h-full w-full"
          iframeClassName="h-full w-full"
          onReady={handlePlayerReady}
          opts={{
            width: "100%",
            height: "100%",
            playerVars: {
              autoplay: 0,
              modestbranding: 1,
              rel: 0,
            },
          }}
        />
      );
    }

    if (source.kind === "direct") {
      return (
        <video ref={directVideoRef} controls className="h-full w-full bg-black" src={source.url}>
          <track kind="captions" />
        </video>
      );
    }

    if (source.kind === "external") {
      return (
        <div className="flex h-full flex-col">
          <iframe
            src={source.url}
            className="min-h-0 flex-1 border-0 bg-black"
            title={`${activeMatch.title} video`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
          <div className="border-t border-white/10 bg-black/60 p-3">
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm text-indigo-100 hover:text-indigo-50"
            >
              Open on {source.label}
              <ArrowLeft className="h-4 w-4 rotate-180" />
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="grid h-full place-items-center bg-black/50 p-6 text-center">
        <div>
          <p className="text-sm font-medium text-zinc-100">No video source</p>
          <p className="mt-1 text-xs text-zinc-400">Add a video URL below.</p>
        </div>
      </div>
    );
  };

  const canSeekVideo =
    activeMatch.videoSource.kind === "youtube" || activeMatch.videoSource.kind === "direct";

  const seekToTimestamp = (timestamp: string) => {
    const seconds = timestampToSeconds(timestamp);
    if (activeMatch.videoSource.kind === "youtube") {
      const player = playerRef.current;
      if (!player) return;
      player.seekTo(seconds, true);
      player.playVideo();
      return;
    }

    if (activeMatch.videoSource.kind === "direct") {
      const video = directVideoRef.current;
      if (!video) return;
      video.currentTime = seconds;
      void video.play();
      return;
    }

    setAdminMsg("This video source does not allow in-page seeking. Open it on the source site to navigate there.");
  };

  const playerPayload = () => ({
    name: playerName.trim(),
    position: playerPosition.trim() || "ST",
    team_name: playerTeam.trim() || "Team A",
  });

  const hasDuplicatePlayer = (payload: ReturnType<typeof playerPayload>, exceptId?: string | null) =>
    players.some(
      (p) =>
        p.id !== exceptId &&
        normalize(p.name) === normalize(payload.name) &&
        normalize(p.position) === normalize(payload.position) &&
        normalize(p.team_name) === normalize(payload.team_name)
    );

  const resetPlayerForm = () => {
    setPlayerName("");
    setPlayerPosition("ST");
    setPlayerTeam("Team A");
    setEditingPlayerId(null);
  };

  const resetMatchForm = () => {
    setMatchTitle("");
    setMatchDate(new Date().toISOString().slice(0, 10));
    setMatchVideoUrl("");
    setEditingMatchId(null);
  };

  const resetEventForm = () => {
    setEventPlayerId("");
    setEventType("Goal");
    setEventTimestamp("00:00");
    setEditingEventId(null);
  };

  const savePlayer = async () => {
    const payload = playerPayload();
    if (!payload.name) return;
    if (hasDuplicatePlayer(payload, editingPlayerId)) {
      setAdminMsg("This player already exists with the same name, position, and team.");
      return;
    }

    setAdminMsg("");
    setAdminBusy(true);
    try {
      const { error } = editingPlayerId
        ? await supabase.from("players").update(payload).eq("id", editingPlayerId)
        : await supabase.from("players").insert(payload);
      if (error) throw error;
      setAdminMsg(editingPlayerId ? "Player updated." : "Player saved.");
      resetPlayerForm();
      await refreshData();
    } catch (err) {
      setAdminMsg(getErrorMessage(err));
    } finally {
      setAdminBusy(false);
    }
  };

  const saveMatch = async () => {
    const payload = {
      title: matchTitle.trim(),
      date: matchDate,
      video_url: matchVideoUrl.trim() || null,
    };
    if (!payload.title || !payload.date) return;

    setAdminMsg("");
    setAdminBusy(true);
    try {
      if (editingMatchId) {
        const { error } = await supabase.from("matches").update(payload).eq("id", editingMatchId);
        if (error) throw error;
        setAdminMsg("Match updated.");
      } else {
        const { data, error } = await supabase.from("matches").insert(payload).select("id").single();
        if (error) throw error;
        setActiveMatchId(data.id);
        setAdminMsg("Match saved.");
      }
      const targetMatchId = editingMatchId || activeMatchId;
      resetMatchForm();
      await refreshData(targetMatchId);
    } catch (err) {
      setAdminMsg(getErrorMessage(err));
    } finally {
      setAdminBusy(false);
    }
  };

  const saveEvent = async () => {
    if (!activeMatchId || !eventPlayerId) return;
    const cleanTimestamp = secondsToTimestamp(timestampToSeconds(eventTimestamp));
    const payload = {
      match_id: activeMatchId,
      player_id: eventPlayerId,
      type: eventType,
      timestamp: cleanTimestamp,
    };

    setAdminMsg("");
    setAdminBusy(true);
    try {
      const { error } = editingEventId
        ? await supabase.from("match_events").update(payload).eq("id", editingEventId)
        : await supabase.from("match_events").insert(payload);
      if (error) throw error;
      setAdminMsg(editingEventId ? "Event updated." : `Event saved at ${cleanTimestamp}.`);
      resetEventForm();
      await refreshData(activeMatchId);
    } catch (err) {
      setAdminMsg(getErrorMessage(err));
    } finally {
      setAdminBusy(false);
    }
  };

  const addRosterPlayer = async () => {
    if (!activeMatchId || !rosterPlayerId) return;
    setAdminMsg("");
    setAdminBusy(true);
    try {
      const { error } = await supabase
        .from("match_players")
        .insert({ match_id: activeMatchId, player_id: rosterPlayerId });
      if (error) throw error;
      setRosterPlayerId("");
      setAdminMsg("Player added to match squad.");
      await refreshData(activeMatchId);
    } catch (err) {
      setAdminMsg(getErrorMessage(err));
    } finally {
      setAdminBusy(false);
    }
  };

  const deleteRow = async (
    label: string,
    runDelete: () => PromiseLike<{ error: unknown }>,
    afterDelete?: () => void
  ) => {
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    setAdminMsg("");
    setAdminBusy(true);
    try {
      const { error } = await runDelete();
      if (error) throw error;
      afterDelete?.();
      setAdminMsg(`${label} deleted.`);
      await refreshData(activeMatchId);
    } catch (err) {
      setAdminMsg(getErrorMessage(err));
    } finally {
      setAdminBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(1200px_circle_at_20%_10%,rgba(99,102,241,0.22),transparent_55%),radial-gradient(1000px_circle_at_85%_25%,rgba(34,197,94,0.12),transparent_50%),radial-gradient(900px_circle_at_50%_90%,rgba(244,63,94,0.10),transparent_55%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950 via-zinc-950 to-black" />
      </div>

      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10"
              title="Back to viewer"
            >
              <ArrowLeft className="h-5 w-5 text-zinc-200" />
            </Link>
            <div>
              <p className="text-sm text-zinc-400">Admin</p>
              <h1 className="text-lg font-semibold tracking-tight">Match Control</h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
            <BadgeCheck className="h-4 w-4 text-emerald-300" />
            {envOk ? "Supabase live" : "Missing .env.local"}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-6 py-8">
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-zinc-400">Video source</p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">{activeMatch.title}</h2>
                  <p className="mt-1 text-sm text-zinc-400">Watch the match and log events into Supabase.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                    <CalendarDays className="h-4 w-4 text-zinc-300" />
                    {activeMatch.date}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                    <Users className="h-4 w-4 text-zinc-300" />
                    {matchPlayers.length} involved
                  </span>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-white/5 to-black/40">
                <div className="relative aspect-video w-full">
                  {renderVideo(activeMatch.videoSource)}
                </div>

                <div className="border-t border-white/10 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-400/80" />
                      <p className="text-xs text-zinc-300">Logger</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={activeMatchId}
                        onChange={(e) => setActiveMatchId(e.target.value)}
                        className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none"
                        title="Active match"
                      >
                        {matches.length === 0 ? (
                          <option value="">No matches yet</option>
                        ) : (
                          matches.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.date} - {m.title}
                            </option>
                          ))
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={() => void refreshData()}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-100 hover:bg-white/10"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Refresh
                      </button>
                    </div>
                  </div>

                  {loadError ? (
                    <p className="mt-2 text-sm text-rose-200/90">{loadError}</p>
                  ) : loading ? (
                    <p className="mt-2 text-sm text-zinc-400">Loading...</p>
                  ) : null}
                  {adminMsg ? <p className="mt-2 text-sm text-zinc-300">{adminMsg}</p> : null}
                </div>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-400">Match events</p>
                  <h3 className="mt-1 text-lg font-semibold tracking-tight">Timeline</h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                  {canSeekVideo ? "Seek + play" : "External source"}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {events.map((e) => {
                  const tone =
                    e.type === "Goal"
                      ? "bg-emerald-500/15 text-emerald-200 ring-emerald-400/25"
                      : e.type === "Assist"
                        ? "bg-indigo-500/15 text-indigo-200 ring-indigo-400/25"
                        : "bg-amber-500/15 text-amber-200 ring-amber-400/25";

                  return (
                    <div key={e.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 text-left"
                        onClick={() => {
                          seekToTimestamp(e.timestamp);
                        }}
                      >
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${tone}`}>
                          {e.type}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-100">{e.player?.name ?? "Unknown player"}</p>
                          <p className="text-xs text-zinc-400">Match: {activeMatch.title}</p>
                        </div>
                        <p className="shrink-0 font-mono text-xs text-zinc-300">{e.timestamp}</p>
                      </button>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(e.id);
                            setEventType(e.type);
                            setEventPlayerId(e.player_id);
                            setEventTimestamp(e.timestamp);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 text-xs text-zinc-200 hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void deleteRow("event", async () => supabase.from("match_events").delete().eq("id", e.id), resetEventForm)
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2 text-xs text-rose-100 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
                {events.length === 0 && !loading ? <p className="text-sm text-zinc-500">No events yet.</p> : null}
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-zinc-400">Players</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">{editingPlayerId ? "Edit player" : "Add player"}</h3>
              <div className="mt-4 grid gap-3">
                <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Name" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                <input value={playerPosition} onChange={(e) => setPlayerPosition(e.target.value)} placeholder="Position" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                <input value={playerTeam} onChange={(e) => setPlayerTeam(e.target.value)} placeholder="Team" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                <div className="flex gap-2">
                  <button type="button" disabled={adminBusy || !playerName.trim()} onClick={() => void savePlayer()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500/15 px-3 text-sm text-indigo-100 ring-1 ring-inset ring-indigo-400/30 hover:bg-indigo-500/20 disabled:opacity-50">
                    {editingPlayerId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {editingPlayerId ? "Update player" : "Save player"}
                  </button>
                  {editingPlayerId ? (
                    <button type="button" onClick={resetPlayerForm} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-100 hover:bg-white/10">
                      <X className="h-4 w-4" />
                      Cancel
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {players.map((p) => (
                  <div key={p.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">{p.name}</p>
                        <p className="text-xs text-zinc-400">{p.position} - {p.team_name}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => {
                          setEditingPlayerId(p.id);
                          setPlayerName(p.name);
                          setPlayerPosition(p.position);
                          setPlayerTeam(p.team_name);
                        }} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10" title="Edit player">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => void deleteRow("player", async () => supabase.from("players").delete().eq("id", p.id), resetPlayerForm)} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20" title="Delete player">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-zinc-400">Matches</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">{editingMatchId ? "Edit match" : "Add match"}</h3>
              <div className="mt-4 grid gap-3">
                <input value={matchTitle} onChange={(e) => setMatchTitle(e.target.value)} placeholder="Match title" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                <input type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none" />
                <input value={matchVideoUrl} onChange={(e) => setMatchVideoUrl(e.target.value)} placeholder="Video URL, YouTube ID, or direct file" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                <div className="flex gap-2">
                  <button type="button" disabled={adminBusy || !matchTitle.trim() || !matchDate} onClick={() => void saveMatch()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-500/15 px-3 text-sm text-emerald-100 ring-1 ring-inset ring-emerald-400/30 hover:bg-emerald-500/20 disabled:opacity-50">
                    {editingMatchId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {editingMatchId ? "Update match" : "Save match"}
                  </button>
                  {editingMatchId ? (
                    <button type="button" onClick={resetMatchForm} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-100 hover:bg-white/10">
                      <X className="h-4 w-4" />
                      Cancel
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {matches.map((m) => (
                  <div key={m.id} className={`rounded-xl border p-3 ${m.id === activeMatchId ? "border-emerald-400/30 bg-emerald-500/10" : "border-white/10 bg-black/20"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <button type="button" onClick={() => setActiveMatchId(m.id)} className="min-w-0 text-left">
                        <p className="truncate text-sm font-medium text-zinc-100">{m.title}</p>
                        <p className="text-xs text-zinc-400">{m.date}</p>
                      </button>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => {
                          setEditingMatchId(m.id);
                          setMatchTitle(m.title);
                          setMatchDate(m.date);
                          setMatchVideoUrl(m.youtube_video_id ?? "");
                        }} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10" title="Edit match">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => void deleteRow("match and its events", async () => {
                          const eventDelete = await supabase.from("match_events").delete().eq("match_id", m.id);
                          if (eventDelete.error) return eventDelete;
                          return supabase.from("matches").delete().eq("id", m.id);
                        }, resetMatchForm)} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20" title="Delete match">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {matches.length === 0 && !loading ? <p className="text-sm text-zinc-500">No matches yet.</p> : null}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-zinc-400">Match squad</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">Active roster</h3>

              {!rosterAvailable ? (
                <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm text-amber-100">
                  Run the match_players migration to enable squad management.
                </p>
              ) : (
                <>
                  <div className="mt-4 grid gap-3">
                    <select
                      value={rosterPlayerId}
                      onChange={(e) => setRosterPlayerId(e.target.value)}
                      className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none"
                    >
                      <option value="">Select player...</option>
                      {availableRosterPlayers.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} - {p.position}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={adminBusy || !activeMatchId || !rosterPlayerId}
                      onClick={() => void addRosterPlayer()}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500/15 px-3 text-sm text-sky-100 ring-1 ring-inset ring-sky-400/30 hover:bg-sky-500/20 disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add to squad
                    </button>
                  </div>

                  <div className="mt-5 space-y-2">
                    {roster.map((row) => (
                      <div key={row.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-100">{row.player?.name ?? "Unknown player"}</p>
                            <p className="text-xs text-zinc-400">{row.player?.position ?? "-"} - {row.player?.team_name ?? "-"}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void deleteRow("squad player", async () => supabase.from("match_players").delete().eq("id", row.id))}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20"
                            title="Remove from squad"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {roster.length === 0 ? <p className="text-sm text-zinc-500">No squad players yet.</p> : null}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-zinc-400">Events</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight">{editingEventId ? "Edit event" : "Add event"}</h3>
              <div className="mt-4 grid gap-3">
                <select value={eventType} onChange={(e) => setEventType(e.target.value as (typeof eventTypes)[number])} className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none">
                  {eventTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
                <select value={eventPlayerId} onChange={(e) => setEventPlayerId(e.target.value)} className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none">
                  <option value="">Select player...</option>
                  {eventPlayerOptions.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} - {p.position}</option>
                  ))}
                </select>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <input value={eventTimestamp} onChange={(e) => setEventTimestamp(e.target.value)} placeholder="MM:SS" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none" />
                  <button
                    type="button"
                    disabled={!canSeekVideo}
                    onClick={() => {
                      const seconds =
                        activeMatch.videoSource.kind === "direct"
                          ? directVideoRef.current?.currentTime ?? 0
                          : playerRef.current?.getCurrentTime?.() ?? 0;
                      setEventTimestamp(secondsToTimestamp(seconds));
                    }}
                    className="h-10 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-100 hover:bg-white/10 disabled:opacity-50"
                  >
                    Moment
                  </button>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={adminBusy || !activeMatchId || !eventPlayerId} onClick={() => void saveEvent()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-500/15 px-3 text-sm text-amber-100 ring-1 ring-inset ring-amber-400/30 hover:bg-amber-500/20 disabled:opacity-50">
                    {editingEventId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {editingEventId ? "Update event" : "Save event"}
                  </button>
                  {editingEventId ? (
                    <button type="button" onClick={resetEventForm} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-zinc-100 hover:bg-white/10">
                      <X className="h-4 w-4" />
                      Cancel
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
