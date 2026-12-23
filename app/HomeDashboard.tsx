"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useExplorerData } from "../lib/useExplorerData";
import { fetchChallenge } from "../lib/challenge-client";
import { formatDay } from "../lib/ehChallenge";
import { personURL } from "../lib/ehProfile";
import { attendanceBuckets, attendanceWorkouts, rawAttendanceURL, regionPulse, summarizeAttendance, weeklyPostCounts } from "../lib/attendanceTrends";
import { aoURL } from "../lib/aoProfile";
import { defaultDataFilters, normalizeDataName, summarizePax, type ExplorerData } from "../lib/dataExplorer";
import { addDataDays, buildMilestones } from "../lib/milestones";
import { insightDate } from "./DataInsightsFrame";
import LineChart from "./LineChart";
import Sparkline from "./Sparkline";
import { legacyTabTarget } from "../lib/askContext";
import { Icon, MAX_QUESTION, T, useAskQuestion } from "./AppShell";

const card = "rounded-xl p-3.5";
const cardStyle = { background: T.surface, border: `1px solid ${T.border}` };
const focus = "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#c4b5fd]";
const num = (n: number) => n.toLocaleString("en-US");
const profileURL = (name: string) => "/data?" + new URLSearchParams({ period: "all", pax: name });

function Card({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${card} ${className}`} style={cardStyle} aria-label={title}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Change({ now, before, unit = "" }: { now: number; before: number; unit?: string }) {
  const diff = now - before;
  if (!diff) return <div className="text-xs" style={{ color: T.muted }}>Same as prior 7 days</div>;
  return (
    <div className="text-xs" style={{ color: diff > 0 ? T.up : T.down }}>
      <span aria-hidden="true">{diff > 0 ? "▲" : "▼"}</span> {num(Math.abs(diff))}{unit} {diff > 0 ? "more" : "fewer"} than prior
    </div>
  );
}

function Stat({ label, value, href, children }: { label: string; value: ReactNode; href?: string; children?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-xs" style={{ color: T.muted }}>{label}</div>
      <div className="text-[26px] font-extrabold tabular-nums leading-tight">
        {href ? <Link href={href} className={`rounded hover:underline ${focus}`}>{value}</Link> : value}
      </div>
      {children}
    </div>
  );
}

function LastSevenDays({ data }: { data: ExplorerData }) {
  const { current, previous } = useMemo(() => regionPulse(data), [data]);
  const range = { period: "custom", from: current.from, to: current.to, jump: "results" };
  return (
    <Card title="Last 7 days" action={<span className="text-xs" style={{ color: T.muted }}>{insightDate(current.from)} – {insightDate(current.to)}</span>}>
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat label="Posts" value={num(current.posts)} href={rawAttendanceURL("", current.from, current.to)}><Change now={current.posts} before={previous.posts} /></Stat>
        <Stat label="Unique PAX" value={num(current.pax)} href={"/data?" + new URLSearchParams({ view: "pax", ...range })}><Change now={current.pax} before={previous.pax} /></Stat>
        <Stat label="Bedrock FNGs" value={num(current.fngs)} href={"/data?" + new URLSearchParams({ view: "raw", ...range, region: "bedrock", flags: "fng" })}><Change now={current.fngs} before={previous.fngs} /></Stat>
        <Stat label="Biggest turnout" value={current.topAO ? <span className="text-[19px]">{current.topAO.site}</span> : "—"} href={current.topAO ? aoURL(current.topAO.site) : undefined}>
          {current.topAO && <div className="text-xs" style={{ color: T.muted }}>{current.topAO.average.toFixed(1)} PAX per workout</div>}
        </Stat>
      </div>
    </Card>
  );
}

function EhCard() {
  const { data, isPending, isError } = useQuery({ queryKey: ["eh-challenge", "challenge"], queryFn: () => fetchChallenge("challenge"), staleTime: 5 * 60 * 1000 });
  const link = <Link href="/eh-challenge" className={`flex min-h-10 items-center rounded text-[13px] underline underline-offset-2 ${focus}`} style={{ color: T.link }}>Leaderboard ›</Link>;
  if (isPending) return <Card title="EH Challenge 2026" action={link}><p className="text-sm" style={{ color: T.muted }} role="status">Loading standings…</p></Card>;
  if (isError || !data) return <Card title="EH Challenge 2026" action={link}><p className="text-sm" style={{ color: T.muted }}>Couldn’t load standings.</p></Card>;
  const pct = data.goal ? Math.min(100, (data.regionFngs / data.goal) * 100) : 0;
  const top = data.leaderboard.slice(0, 3);
  return (
    <Card title="EH Challenge 2026" action={link}>
      <div className="text-[13px]" style={{ color: T.muted }}>
        <strong className="text-[28px] tabular-nums" style={{ color: T.text }}>{data.regionFngs}</strong> / {data.goal} FNGs · ends {formatDay(data.end)}
      </div>
      <div role="progressbar" aria-label={`${data.regionFngs} of ${data.goal} FNGs`} aria-valuenow={data.regionFngs} aria-valuemin={0} aria-valuemax={data.goal}
        className="mb-2.5 mt-2 h-2.5 rounded-[5px]" style={{ background: T.raised }}>
        <div className="h-2.5 rounded-[5px]" style={{ width: `${pct}%`, background: T.gradient }} />
      </div>
      {top.length ? (
        <ol>
          {top.map((e, i) => (
            <li key={e.name} className="flex min-h-10 items-center gap-2.5" style={{ borderTop: `1px solid ${T.border}` }}>
              <span className="w-5" style={{ color: T.muted }}>{i + 1}</span>
              <Link href={personURL(e.name, "challenge")} className={`flex-1 rounded font-semibold hover:underline ${focus}`}>{e.name}</Link>
              <span className="tabular-nums">{e.total} pts</span>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm" style={{ color: T.muted }}>No challenge points yet.</p>}
    </Card>
  );
}

function Tile({ href, icon, title, detail }: { href: string; icon: string; title: string; detail: string }) {
  return (
    <Link href={href} className={`${card} flex min-h-[92px] flex-col gap-1.5 hover:bg-white/[0.03] ${focus}`} style={cardStyle}>
      <span style={{ color: T.link }}><Icon name={icon} size={18} /></span>
      <strong className="text-[15px]">{title} ›</strong>
      <span className="text-xs" style={{ color: T.muted }}>{detail}</span>
    </Link>
  );
}

function AskBox() {
  const { ask, error } = useAskQuestion();
  const [question, setQuestion] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <section className={card} style={cardStyle}>
      <form onSubmit={(e) => { e.preventDefault(); if (ask(question)) setSent(true); }}>
        <label htmlFor="home-ask" className="text-sm font-bold">Ask a question</label>
        <div className="mt-2 flex gap-2">
          <input id="home-ask" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Who missed the last 30 days?" maxLength={MAX_QUESTION}
            className={`min-h-11 min-w-0 flex-1 rounded-[10px] px-3 text-base sm:text-sm outline-none ${focus}`} style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
          <button type="submit" aria-label="Ask" disabled={sent || !question.trim()} className={`flex h-11 w-11 items-center justify-center rounded-[10px] text-white cursor-pointer disabled:opacity-40 ${focus}`} style={{ background: T.gradient }}>
            <Icon name="send" size={18} />
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-xs" style={{ color: T.down }}>{error}</p>}
        <p className="mt-2 text-xs" style={{ color: T.muted }}>Answers can be wrong; each one links to the page it used.</p>
      </form>
    </section>
  );
}

function SearchBox() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event("bedrock-open-search"))}
      className={`flex min-h-12 w-full items-center gap-2.5 rounded-[10px] px-3.5 text-left text-base cursor-text ${focus}`}
      style={{ background: T.surface, border: `1px solid ${T.border}`, color: T.muted }}>
      <Icon name="search" size={18} /> Find a PAX or AO…
    </button>
  );
}

function useHomeStats(data: ExplorerData | undefined) {
  return useMemo(() => {
    if (!data) return null;
    const year = data.asOf.slice(0, 4);
    const filters = { ...defaultDataFilters(data.asOf), view: "pax" as const, period: "year" as const, year };
    const pax = summarizePax(data, filters).sort((a, b) => b.posts - a.posts || a.name.localeCompare(b.name));
    const workouts = attendanceWorkouts(data);
    const from13 = addDataDays(data.asOf, -7 * 13 + 1);
    const avg = summarizeAttendance(workouts, from13, data.asOf).average;
    const buckets = attendanceBuckets(workouts, data.asOf, 13);
    const all = buildMilestones(data, "major");
    // Lead with 500s and 1,000s, the milestones worth a shout-out; fall back to 100s.
    const big = (m: { target: number }) => m.target >= 500;
    const forecasts = all.forecasts.filter((f) => f.projected).some(big) ? all.forecasts.filter((f) => f.projected && big(f)) : all.forecasts.filter((f) => f.projected);
    const reached = all.reached.some(big) ? all.reached.filter(big) : all.reached;
    const weekly = weeklyPostCounts(data, 12);
    return { year, pax, avg, buckets, forecasts, reached, weekly };
  }, [data]);
}

export default function HomeDashboard() {
  const router = useRouter();
  // Old links to the chat-first home opened tabs with ?tab=.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = legacyTabTarget(params, window.location.hash);
    if (target) router.replace(target);
  }, [router]);
  const query = useExplorerData();
  const stats = useHomeStats(query.data);
  const nextMilestone = stats?.forecasts.find((f) => f.projected);

  const tiles = (
    <div className="grid grid-cols-2 gap-2.5 lg:hidden">
      <Tile href="/data" icon="stats" title="Attendance" detail={stats ? `${num(stats.pax.length)} PAX in ${stats.year}` : "PAX stats, Kotter, raw rows"} />
      <Tile href="/data/trends" icon="stats" title="Trends" detail={stats?.avg ? `${stats.avg.toFixed(1)} average turnout` : "Turnout graphs"} />
      <Tile href="/data/aos" icon="pin" title="AOs" detail="Turnout, top Qs" />
      <Tile href="/data/milestones" icon="eh" title="Milestones" detail={nextMilestone ? `Next: ${nextMilestone.name} to ${num(nextMilestone.target)}` : "Post forecasts"} />
    </div>
  );
  const community = (
    <Link href="/data/community" className={`flex min-h-14 items-center justify-between gap-2 rounded-[10px] px-3.5 text-sm hover:bg-white/[0.03] ${focus}`} style={cardStyle}>
      <span><strong>Community</strong> <span className="text-xs" style={{ color: T.muted }}>· FNG follow-through, EH tree, first Qs</span></span>
      <span aria-hidden="true">›</span>
    </Link>
  );
  const wrapped = (
    <Link href="/wrapped" className={`relative flex min-h-[92px] items-center overflow-hidden rounded-xl bg-[#0A0908] px-4 text-[#F4F0E4] ${focus}`} style={{ border: "1px solid #F5B82E" }}>
      <span className="relative z-10 text-[22px] font-extrabold leading-tight">2026 Bedrock Wrapped<span className="block text-sm font-semibold text-[#F5B82E]">Dig up your year ›</span></span>
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
      <img src="/wrapped/art/pickaxe.webp" alt="" className="absolute -right-6 top-1/2 h-[100px] w-auto -translate-y-1/2" />
    </Link>
  );
  const footer = (
    <p className="flex justify-center gap-[18px] text-[13px]">
      <Link href="/how-it-works" className={`rounded py-3 underline underline-offset-2 ${focus}`} style={{ color: T.link }}>How it works</Link>
      <Link href="/connect" className={`rounded py-3 underline underline-offset-2 ${focus}`} style={{ color: T.link }}>Connect your agent</Link>
    </p>
  );

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-3 p-3.5 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-4 lg:px-6 lg:py-5">
      <h1 className="sr-only">Bedrock Data</h1>
      <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
        <div className="lg:hidden"><SearchBox /></div>
        {wrapped}
        {query.isPending ? (
          <section className={card} style={cardStyle}><p className="text-sm" style={{ color: T.muted }} role="status">Loading recorded attendance…</p></section>
        ) : !query.data ? (
          <section className={card} style={cardStyle} role="alert">
            <p className="text-sm">We couldn’t read the attendance sheet.</p>
            <button onClick={() => query.refetch()} className={`mt-2 min-h-11 rounded-[10px] px-3 text-sm cursor-pointer ${focus}`} style={{ border: `1px solid ${T.border}` }}>Try again</button>
          </section>
        ) : (
          <LastSevenDays data={query.data} />
        )}
        <div className="lg:hidden"><EhCard /></div>
        {tiles}
        <div className="lg:hidden">{community}</div>
        {stats && (
          <>
            <section className={`${card} hidden lg:block`} style={cardStyle} aria-labelledby="home-chart-heading">
              <h2 id="home-chart-heading" className="text-[15px] font-bold">Average PAX per workout · last 13 weeks <Link href="/data/trends" className={`rounded text-[13px] font-normal underline underline-offset-2 ${focus}`} style={{ color: T.link }}>Trends ›</Link></h2>
              <LineChart
                title="Average PAX per workout · last 13 weeks"
                description="Average PAX per workout each week for the last 13 weeks, all AOs."
                labels={stats.buckets.map((b) => insightDate(b.start))}
                series={[{ name: "Average PAX", color: "#a78bfa", values: stats.buckets.map((b) => (b.average === null ? null : Math.round(b.average * 10) / 10)) }]}
                pointTitle={(_, i, v) => `Week of ${insightDate(stats.buckets[i].start)}: ${v.toFixed(1)} PAX per workout`}
                pointTarget={(_, i) => rawAttendanceURL("", stats.buckets[i].start, stats.buckets[i].end)}
              />
            </section>
            <section className={`hidden overflow-hidden rounded-xl lg:block`} style={cardStyle} aria-labelledby="home-top-heading">
              <h2 id="home-top-heading" className="px-3.5 py-3 text-[15px] font-bold">
                Most posts, {stats.year} · <Link href="/data" className={`rounded underline underline-offset-2 ${focus}`} style={{ color: T.link }}>All attendance ›</Link>
              </h2>
              <table className="w-full text-[13px] tabular-nums">
                <thead style={{ background: T.raised, color: T.muted }}>
                  <tr><th className="px-3.5 py-2.5 text-left font-semibold">PAX</th><th className="px-3.5 text-right font-semibold">Posts</th><th className="px-3.5 text-right font-semibold">Qs</th><th className="px-3.5 text-left font-semibold">Last 12 wks</th><th className="px-3.5 text-right font-semibold">Best streak</th></tr>
                </thead>
                <tbody>
                  {stats.pax.slice(0, 5).map((p) => (
                    <tr key={p.name} style={{ borderTop: `1px solid ${T.border}` }}>
                      <td className="px-3.5 py-2.5"><Link href={profileURL(p.name)} className={`rounded font-semibold underline underline-offset-2 ${focus}`} style={{ color: T.link }}>{p.name}</Link></td>
                      <td className="px-3.5 text-right">{num(p.posts)}</td>
                      <td className="px-3.5 text-right">{num(p.qs)}</td>
                      <td className="px-3.5"><Sparkline values={stats.weekly.get(normalizeDataName(p.name)) ?? Array(12).fill(0)} total={num((stats.weekly.get(normalizeDataName(p.name)) ?? []).reduce((a, b) => a + b, 0))} /></td>
                      <td className="px-3.5 text-right">{p.streak}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
      <aside className="flex min-w-0 flex-col gap-3 lg:gap-4" aria-label="Challenge, questions, and milestones">
        <div className="hidden lg:block"><EhCard /></div>
        <AskBox />
        {stats && (
          <section className={`${card} hidden lg:block`} style={cardStyle} aria-labelledby="home-milestones-heading">
            <div className="mb-1 flex items-baseline justify-between">
              <h2 id="home-milestones-heading" className="text-[15px] font-bold">Milestones</h2>
              <Link href="/data/milestones" className={`rounded text-[13px] underline underline-offset-2 ${focus}`} style={{ color: T.link }}>All ›</Link>
            </div>
            <ul>
              {stats.forecasts.filter((f) => f.projected).slice(0, 2).map((f) => (
                <li key={f.name + f.target} className="flex min-h-10 items-center justify-between gap-2 text-sm" style={{ borderTop: `1px solid ${T.border}` }}>
                  <Link href={profileURL(f.name)} className={`rounded font-semibold hover:underline ${focus}`}>{f.name} · {num(f.target)} posts</Link>
                  <span className="text-xs" style={{ color: T.muted }}>est. {new Date(f.projected + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", year: "numeric" })}</span>
                </li>
              ))}
              {stats.reached.slice(0, 1).map((r) => (
                <li key={r.name + r.target} className="flex min-h-10 items-center justify-between gap-2 text-sm" style={{ borderTop: `1px solid ${T.border}` }}>
                  <Link href={profileURL(r.name)} className={`rounded font-semibold hover:underline ${focus}`}><span aria-hidden="true">✓ </span>{r.name} · {num(r.target)} posts</Link>
                  <span className="text-xs" style={{ color: T.muted }}>reached {insightDate(r.date)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="hidden lg:block">{community}</div>
        {footer}
      </aside>
    </main>
  );
}
