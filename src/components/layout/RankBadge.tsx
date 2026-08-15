const C: Record<string, string> = { Recruit: "text-slate-400 border-slate-500", Squire: "text-emerald-400 border-emerald-600", Knight: "text-teal-400 border-teal-600", Paladin: "text-violet-400 border-violet-600", Archmage: "text-amber-400 border-amber-600", Hero: "text-coral-400 border-coral-600", Legend: "text-gold-400 border-gold-500", Demigod: "text-gold-400 border-gold-400" };
export function RankBadge({ rank }: { rank: string }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${C[rank] ?? "text-slate-400 border-slate-500"}`}>{rank}</span>;
}
