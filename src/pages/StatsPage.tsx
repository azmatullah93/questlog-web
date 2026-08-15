import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStats, useTimeseries } from "../hooks/useData";
import { XPRing } from "../components/layout/XPRing";
import { SkeletonCard, SkeletonChart, SkeletonLine } from "../components/ui/Skeleton";
import { PageHeader } from "../components/layout/PageHeader";

export default function StatsPage() {
  const { data: stats, isPending: statsPending } = useStats();
  const { data: timeseries, isPending: timeseriesPending } = useTimeseries(30);

  if (statsPending || timeseriesPending) {
    return <div className="space-y-4"><SkeletonCard><SkeletonLine width="w-1/2" /><SkeletonChart /></SkeletonCard><SkeletonCard><SkeletonLine width="w-1/3" /><SkeletonChart /></SkeletonCard></div>;
  }

  if (!stats || !timeseries) return <p className="py-10 text-center text-sm text-slate-400">Stats are unavailable right now.</p>;

  const chartData = timeseries.map((point) => ({ date: point.date.slice(5), xp: point.xp, blocks: point.blocksCompleted }));
  return (
    <div className="space-y-5">
      <PageHeader title="Stats" description="See the longer view: XP, completed blocks, levels, streaks, and momentum over time." />
      <section className="flex items-center gap-4 rounded-2xl border border-surface-700 bg-surface-800 p-5">
        <XPRing level={stats.level} xpIntoLevel={stats.xpIntoLevel} xpForNextLevel={stats.xpForNextLevel} size={96} strokeWidth={7} />
        <div><p className="font-mono text-xs uppercase tracking-wider text-slate-500">Progress</p><p className="mt-1 font-display text-xl font-semibold text-white">{stats.totalXP.toLocaleString()} XP</p><p className="mt-1 text-sm text-slate-400">{stats.rank} · {stats.currentStreak}-day streak</p></div>
      </section>
      <ChartCard title="XP over time"><ResponsiveContainer width="100%" height={220}><LineChart data={chartData}><CartesianGrid stroke="#2a2a5e" vertical={false} /><XAxis dataKey="date" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip contentStyle={{ background: "#1a1a3e", border: "1px solid #2a2a5e" }} /><Line type="monotone" dataKey="xp" stroke="#f0c040" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></ChartCard>
      <ChartCard title="Completed blocks"><ResponsiveContainer width="100%" height={220}><BarChart data={chartData}><CartesianGrid stroke="#2a2a5e" vertical={false} /><XAxis dataKey="date" stroke="#64748b" fontSize={11} /><YAxis allowDecimals={false} stroke="#64748b" fontSize={11} /><Tooltip contentStyle={{ background: "#1a1a3e", border: "1px solid #2a2a5e" }} /><Legend /><Bar dataKey="blocks" name="Blocks" fill="#2dd4bf" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
      <div className="grid grid-cols-2 gap-3"><Stat label="Days logged" value={stats.daysLogged} /><Stat label="Full days" value={stats.fullDays} /><Stat label="Badges" value={`${stats.badgeCounts.unlocked}/${stats.badgeCounts.total}`} /><Stat label="Longest streak" value={stats.longestStreak} /></div>
      {Object.keys(stats.countersAllTime).length > 0 && <section aria-label="Lifetime counters" className="rounded-2xl border border-surface-700 bg-surface-800 p-4"><h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">Lifetime counters</h3><p className="mt-1 text-xs text-slate-500">Every +/− tally you recorded on your blocks, added up.</p><div className="mt-3 flex flex-wrap gap-2">{Object.entries(stats.countersAllTime).map(([key, value]) => <span key={key} className="rounded-lg border border-surface-600 bg-surface-900 px-3 py-1.5 text-sm text-slate-300">{key.replace(/-/g, " ")}<span className="ms-2 font-mono font-bold text-gold-400">{value}</span></span>)}</div></section>}
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) { return <section className="rounded-2xl border border-surface-700 bg-surface-800 p-4"><h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-slate-300">{title}</h3>{children}</section>; }
function Stat({ label, value }: { label: string; value: string | number }) { return <div className="rounded-xl border border-surface-700 bg-surface-800 p-4"><p className="font-display text-xl font-semibold text-white">{value}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">{label}</p></div>; }
