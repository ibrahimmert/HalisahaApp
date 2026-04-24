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

export default function Home() {
  const players = [
    { name: "Mert Kaya", position: "ST", goals: 12, assists: 4 },
    { name: "Emre Yıldız", position: "RW", goals: 7, assists: 9 },
    { name: "Burak Demir", position: "CM", goals: 4, assists: 8 },
    { name: "Can Arslan", position: "LB", goals: 1, assists: 5 },
    { name: "Ahmet Çelik", position: "GK", goals: 0, assists: 1 },
  ] as const;

  const matches = [
    {
      date: "2026-04-21",
      fixture: "Team A vs Team B",
      score: "8–6",
      videoUrl: "https://example.com/video/match-0421",
    },
    {
      date: "2026-04-14",
      fixture: "Team A vs Team C",
      score: "5–5",
      videoUrl: "https://example.com/video/match-0414",
    },
    {
      date: "2026-04-07",
      fixture: "Team B vs Team C",
      score: "3–4",
      videoUrl: "https://example.com/video/match-0407",
    },
  ] as const;

  const events = [
    { type: "Goal", playerName: "Mert Kaya", timestamp: "02:41" },
    { type: "Assist", playerName: "Emre Yıldız", timestamp: "04:10" },
    { type: "Goal", playerName: "Emre Yıldız", timestamp: "09:33" },
    { type: "Card", playerName: "Burak Demir", timestamp: "14:22" },
    { type: "Assist", playerName: "Can Arslan", timestamp: "18:05" },
    { type: "Goal", playerName: "Mert Kaya", timestamp: "22:49" },
  ] as const;

  const totals = players.reduce(
    (acc, p) => {
      acc.goals += p.goals;
      acc.assists += p.assists;
      return acc;
    },
    { goals: 0, assists: 0 }
  );

  const topScorer = [...players].sort((a, b) => b.goals - a.goals)[0];
  const lastMatch = matches[0];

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
              Mock data mode
            </span>
            <a
              href={lastMatch.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs text-indigo-200 ring-1 ring-inset ring-indigo-400/30 hover:bg-indigo-500/20"
              title="Open latest match video source"
            >
              Latest video
              <ArrowUpRight className="h-4 w-4" />
            </a>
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
                    Timeline player (placeholder)
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Hook this up later with real clips, chapters, and event
                    markers.
                  </p>
                </div>
                <div className="hidden items-center gap-2 sm:flex">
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
                  <div className="absolute inset-0 grid place-items-center">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/5">
                        <Play className="h-6 w-6 text-indigo-200" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-100">
                          Video player placeholder
                        </p>
                        <p className="text-xs text-zinc-400">
                          Source:{" "}
                          <a
                            href={lastMatch.videoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-200 hover:text-indigo-100"
                          >
                            {lastMatch.videoUrl}
                          </a>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/10 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-400/80" />
                      <p className="text-xs text-zinc-300">
                        Event markers (mock)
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
                  Across {matches.length} matches (mock).
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-400">Top scorer</p>
                  <Trophy className="h-5 w-5 text-indigo-300" />
                </div>
                <p className="mt-3 text-xl font-semibold tracking-tight">
                  {topScorer.name}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  {topScorer.goals}G · {topScorer.assists}A ·{" "}
                  <span className="text-zinc-300">{topScorer.position}</span>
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
                  Cards included
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {events.map((e, idx) => {
                  const tone =
                    e.type === "Goal"
                      ? "bg-emerald-500/15 text-emerald-200 ring-emerald-400/25"
                      : e.type === "Assist"
                        ? "bg-indigo-500/15 text-indigo-200 ring-indigo-400/25"
                        : "bg-amber-500/15 text-amber-200 ring-amber-400/25";

                  return (
                    <div
                      key={`${e.timestamp}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3"
                    >
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ring-1 ring-inset ${tone}`}
                      >
                        {e.type}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          {e.playerName}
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
                  <p className="text-xs text-zinc-400">Players</p>
                  <p className="mt-1 text-lg font-semibold">{players.length}</p>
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
                    {players
                      .slice()
                      .sort((a, b) => b.goals - a.goals)
                      .map((p) => (
                        <tr key={p.name} className="hover:bg-white/5">
                          <td className="px-4 py-3">
                            <p className="font-medium text-zinc-100">
                              {p.name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              Form rating (placeholder)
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
                {matches.map((m) => (
                  <div
                    key={`${m.date}-${m.fixture}`}
                    className="rounded-xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100">
                          {m.fixture}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                          <CalendarDays className="h-4 w-4" />
                          {m.date}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-zinc-100">
                        {m.score}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <a
                        href={m.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-xs text-indigo-200 hover:text-indigo-100"
                        title={m.videoUrl}
                      >
                        {m.videoUrl}
                      </a>
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-2.5 py-1 text-xs text-zinc-300 ring-1 ring-inset ring-white/10">
                        <Play className="h-3.5 w-3.5" />
                        Watch
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500">
            Built with Next.js, Tailwind, lucide-react. No database connected
            yet.
          </p>
          <p className="text-xs text-zinc-500">
            Next up: auth, team management, real video markers.
          </p>
        </div>
      </footer>
    </div>
  );
}
