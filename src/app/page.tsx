"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Goal,
  Play,
  ShieldAlert,
  Trophy,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getVideoSource, type VideoSource } from "@/lib/video";
import YouTube, { type YouTubeProps } from "react-youtube";

type PlayerRow = {
  id: string;
  name: string;
  position: string;
  team_name: string;
};

type MatchRow = {
  id: string;
  title: string;
  youtube_video_id: string | null;
  date: string; // YYYY-MM-DD
};

type MatchEventRow = {
  id: string;
  match_id: string;
  player_id: string;
  type: "Goal" | "Assist" | "Card" | string;
  timestamp: string; // MM:SS
  player?: { name: string } | null;
};

type MatchPlayerRow = {
  id: string;
  match_id: string;
  player_id: string;
  player?: PlayerRow | null;
};

type YouTubePlayer = {
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
};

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
  return "Failed to load data.";
};

export default function Home() {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const directVideoRef = useRef<HTMLVideoElement | null>(null);
  const handlePlayerReady: YouTubeProps["onReady"] = (e) => {
    playerRef.current = e.target as YouTubePlayer;
  };

  const timestampToSeconds = (timestamp: string) => {
    const [mmRaw, ssRaw] = timestamp.split(":");
    const mm = Number(mmRaw);
    const ss = Number(ssRaw);
    if (!Number.isFinite(mm) || !Number.isFinite(ss)) return 0;
    return mm * 60 + ss;
  };

  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [events, setEvents] = useState<MatchEventRow[]>([]);
  const [roster, setRoster] = useState<MatchPlayerRow[]>([]);
  const [rosterAvailable, setRosterAvailable] = useState(true);
  const [activeMatchId, setActiveMatchId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");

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

      const safePlayers = (playersData ?? []) as PlayerRow[];
      const safeMatches = (matchesData ?? []) as MatchRow[];

      setPlayers(safePlayers);
      setMatches(safeMatches);

      const requestedMatchId = matchIdOverride || activeMatchId;
      const matchId =
        safeMatches.find((match) => match.id === requestedMatchId)?.id ??
        safeMatches[0]?.id ??
        "";
      setActiveMatchId(matchId);

      if (!matchId) {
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
          .eq("match_id", matchId)
          .order("timestamp", { ascending: true }),
        supabase
          .from("match_players")
          .select("id,match_id,player_id,player:players!match_players_player_id_fkey(id,name,position,team_name)")
          .eq("match_id", matchId)
          .order("created_at", { ascending: true }),
      ]);

      if (eventsError) throw eventsError;
      setEvents((eventsData ?? []) as unknown as MatchEventRow[]);
      if (rosterError) {
        setRosterAvailable(false);
        setRoster([]);
      } else {
        setRosterAvailable(true);
        setRoster((rosterData ?? []) as unknown as MatchPlayerRow[]);
      }
    } catch (err) {
      console.error("Failed to load home data", err);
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

  const matchPlayers = useMemo(() => {
    if (rosterAvailable && roster.length > 0) {
      return roster
        .map((row) => row.player)
        .filter((player): player is PlayerRow => Boolean(player));
    }

    const playerIds = new Set(events.map((event) => event.player_id));
    return players.filter((player) => playerIds.has(player.id));
  }, [players, events, roster, rosterAvailable]);

  const playerStats = useMemo(() => {
    const byPlayerId = new Map<string, { goals: number; assists: number }>();
    for (const p of matchPlayers) byPlayerId.set(p.id, { goals: 0, assists: 0 });
    for (const e of events) {
      const slot = byPlayerId.get(e.player_id);
      if (!slot) continue;
      if (e.type === "Goal") slot.goals += 1;
      if (e.type === "Assist") slot.assists += 1;
    }
    return byPlayerId;
  }, [matchPlayers, events]);

  const totals = useMemo(() => {
    let goals = 0;
    let assists = 0;
    for (const e of events) {
      if (e.type === "Goal") goals += 1;
      if (e.type === "Assist") assists += 1;
    }
    return { goals, assists };
  }, [events]);

  const topScorer = useMemo(() => {
    const scored = matchPlayers
      .map((p) => ({
        ...p,
        goals: playerStats.get(p.id)?.goals ?? 0,
        assists: playerStats.get(p.id)?.assists ?? 0,
      }))
      .sort((a, b) => b.goals - a.goals);
    return scored[0];
  }, [matchPlayers, playerStats]);

  const lastMatch = useMemo(() => {
    const m = matches.find((x) => x.id === activeMatchId) ?? matches[0];
    return {
      id: m?.id ?? "",
      date: m?.date ?? "—",
      fixture: m?.title ?? "No match yet",
      score: "—",
      videoSource: getVideoSource(m?.youtube_video_id),
    };
  }, [matches, activeMatchId]);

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
            title={`${lastMatch.fixture} video`}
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
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="grid h-full place-items-center bg-black/50 p-6 text-center">
        <div>
          <p className="text-sm font-medium text-zinc-100">No video source</p>
          <p className="mt-1 text-xs text-zinc-400">Add a video URL from the admin panel.</p>
        </div>
      </div>
    );
  };

  const canSeekVideo =
    lastMatch.videoSource.kind === "youtube" || lastMatch.videoSource.kind === "direct";

  const seekToTimestamp = (timestamp: string) => {
    const seconds = timestampToSeconds(timestamp);
    if (lastMatch.videoSource.kind === "youtube") {
      const player = playerRef.current;
      if (!player) return;
      player.seekTo(seconds, true);
      player.playVideo();
      return;
    }

    if (lastMatch.videoSource.kind === "direct") {
      const video = directVideoRef.current;
      if (!video) return;
      video.currentTime = seconds;
      void video.play();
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
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/5">
              <Trophy className="h-5 w-5 text-indigo-300" />
            </div>
            <div>
              <p className="text-sm text-zinc-400">Halı Saha</p>
              <h1 className="text-lg font-semibold tracking-tight">
                Champions Dashboard
              </h1>
            </div>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
              <BadgeCheck className="h-4 w-4 text-emerald-300" />
              Supabase live
            </span>
            <a
              href={lastMatch.videoSource.kind === "empty" ? "#" : lastMatch.videoSource.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs text-indigo-200 ring-1 ring-inset ring-indigo-400/30 hover:bg-indigo-500/20"
              title="Open selected match video source"
            >
              Match video
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200 hover:bg-white/10"
              title="Go to admin"
            >
              Admin Login
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-6 py-8">
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-400">Match video</p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">
                    {lastMatch.fixture}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Select a match, watch the video, and jump to logged events.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <select
                    value={activeMatchId}
                    onChange={(e) => setActiveMatchId(e.target.value)}
                    className="h-9 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-zinc-100 outline-none"
                    title="Select match"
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
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                    <CalendarDays className="h-4 w-4 text-zinc-300" />
                    {lastMatch.date}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                    <Users className="h-4 w-4 text-zinc-300" />
                    {lastMatch.fixture}
                  </span>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-white/5 to-black/40">
                <div className="relative aspect-video w-full">
                  <div className="w-full aspect-video rounded-lg overflow-hidden">
                    {renderVideo(lastMatch.videoSource)}
                  </div>
                </div>

                <div className="border-t border-white/10 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-400/80" />
                      <p className="text-xs text-zinc-300">
                        Event markers
                      </p>
                    </div>
                    <p className="text-xs text-zinc-500">
                      Score:{" "}
                      <span className="font-medium text-zinc-200">
                        {lastMatch.score}
                      </span>
                    </p>
                  </div>

                  <div className="mt-3">
                    <div className="h-2 w-full rounded-full bg-white/10">
                      <div className="h-2 w-[38%] rounded-full bg-gradient-to-r from-indigo-400/70 via-emerald-400/60 to-fuchsia-400/60" />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                      <span>00:00</span>
                      <span>Half</span>
                      <span>45:00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Total goals</p>
                  <Goal className="h-5 w-5 text-emerald-300" />
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight">
                  {totals.goals}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  Across {matches.length} matches.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Top scorer</p>
                  <Trophy className="h-5 w-5 text-indigo-300" />
                </div>
                <p className="mt-3 text-xl font-semibold tracking-tight">
                  {topScorer?.name ?? "—"}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  {(topScorer?.goals ?? 0)}G · {(topScorer?.assists ?? 0)}A ·{" "}
                  <span className="text-zinc-300">
                    {topScorer?.position ?? "—"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-400">Match events</p>
                  <h3 className="mt-1 text-lg font-semibold tracking-tight">
                    Timeline
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                  {canSeekVideo ? "Seek enabled" : "External source"}
                </span>
              </div>

              {loadError ? (
                <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-100">
                  {loadError}
                </p>
              ) : loading ? (
                <p className="mt-4 text-sm text-zinc-400">Loading...</p>
              ) : null}

              <div className="mt-4 space-y-3">
                {events.map((e, idx) => {
                  const tone =
                    e.type === "Goal"
                      ? "bg-emerald-500/15 text-emerald-200 ring-emerald-400/25"
                      : e.type === "Assist"
                        ? "bg-indigo-500/15 text-indigo-200 ring-indigo-400/25"
                        : "bg-amber-500/15 text-amber-200 ring-amber-400/25";

                  const isSeekable = e.type === "Goal" || e.type === "Assist";

                  return (
                    <div
                      key={`${e.timestamp}-${idx}`}
                      className={`flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3 ${
                        canSeekVideo ? "cursor-pointer hover:bg-white/5" : ""
                      }`}
                      onClick={() => {
                        if (!isSeekable || !canSeekVideo) return;
                        seekToTimestamp(e.timestamp);
                      }}
                    >
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${tone}`}
                      >
                        {e.type}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          {e.player?.name ?? "Unknown player"}
                        </p>
                        <p className="text-xs text-zinc-400">
                          Match: {lastMatch.fixture}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-xs text-zinc-300">
                        {e.timestamp}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm text-zinc-400">Quick stats</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs text-zinc-400">Match players</p>
                  <p className="mt-1 text-lg font-semibold">{matchPlayers.length}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs text-zinc-400">Assists</p>
                  <p className="mt-1 text-lg font-semibold">{totals.assists}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs text-zinc-400">Matches</p>
                  <p className="mt-1 text-lg font-semibold">{matches.length}</p>
                </div>
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-400">Squad</p>
                  <h3 className="mt-1 text-lg font-semibold tracking-tight">
                    Player stats
                  </h3>
                </div>
                <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200 sm:inline-flex">
                  <Users className="h-4 w-4 text-zinc-300" />
                  Position · Goals · Assists
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
                <table className="w-full text-left text-sm">
                  <thead className="bg-black/25 text-xs text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Player</th>
                      <th className="px-4 py-3 font-medium">Pos</th>
                      <th className="px-4 py-3 font-medium">Goals</th>
                      <th className="px-4 py-3 font-medium">Assists</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {matchPlayers
                      .slice()
                      .map((p) => ({
                        ...p,
                        goals: playerStats.get(p.id)?.goals ?? 0,
                        assists: playerStats.get(p.id)?.assists ?? 0,
                      }))
                      .sort((a, b) => b.goals - a.goals)
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-white/5">
                          <td className="px-4 py-3">
                            <p className="font-medium text-zinc-100">
                              {p.name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {p.team_name}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-zinc-300">
                            {p.position}
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-200">
                            {p.goals}
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-200">
                            {p.assists}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-400">Matches</p>
                  <h3 className="mt-1 text-lg font-semibold tracking-tight">
                    Recent games
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-200">
                  <Play className="h-4 w-4 text-zinc-300" />
                  Video source URL
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {matches.map((m) => {
                  const source = getVideoSource(m.youtube_video_id);
                  const isActive = m.id === activeMatchId;

                  return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setActiveMatchId(m.id)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      isActive
                        ? "border-emerald-400/30 bg-emerald-500/10"
                        : "border-white/10 bg-black/20 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">
                          {m.title}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                          <CalendarDays className="h-4 w-4" />
                          {m.date}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-zinc-100">
                        —
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <a
                        href={source.kind === "empty" ? "#" : source.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="truncate text-xs text-indigo-200 hover:text-indigo-100"
                        title={source.kind === "empty" ? "" : source.url}
                      >
                        {source.kind === "empty" ? "No video source" : source.label}
                      </a>
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-2.5 py-1 text-xs text-zinc-300 ring-1 ring-inset ring-white/10">
                        <Play className="h-3.5 w-3.5" />
                        {isActive ? "Selected" : "Select"}
                      </span>
                    </div>
                  </button>
                );
                })}
              </div>
            </div>
          </div>
        </section>

      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500">
            Built with Next.js, Tailwind, lucide-react, Supabase.
          </p>
          <p className="text-xs text-zinc-500">
            Next up: auth, team management, real video markers.
          </p>
        </div>
      </footer>
    </div>
  );
}
