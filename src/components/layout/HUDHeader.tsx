import { RankBadge } from "./RankBadge";
import { StreakDisplay } from "./StreakDisplay";
import { XPBar } from "./XPBar";
import { XPRing } from "./XPRing";
import { SkeletonBar, SkeletonLine, SkeletonRing } from "../ui/Skeleton";
import { useStats } from "../../hooks/useData";

export function HUDHeader({ compact = false }: { compact?: boolean }) {
  const { data, isPending, isError } = useStats();

  if (isPending) return <div className={`flex items-center gap-3 ${compact ? "justify-end" : "h-16 px-4"}`}><SkeletonRing size={compact ? 32 : 48} /><div className="min-w-0"><SkeletonLine width="w-16" /><div className="mt-1 w-24"><SkeletonBar /></div></div><SkeletonLine width="w-10" className="ms-2" /></div>;
  if (isError || !data) return <span className="text-xs text-coral-400">HUD unavailable</span>;

  return (
    <div className={`flex items-center gap-3 ${compact ? "justify-end" : "px-4 py-2"}`}>
      <XPRing level={data.level} xpIntoLevel={data.xpIntoLevel} xpForNextLevel={data.xpForNextLevel} size={compact ? 34 : 48} strokeWidth={compact ? 3 : 4} />
      <div className="min-w-0">
        <div className="flex items-center gap-2"><span className="whitespace-nowrap font-display text-xs font-semibold text-white">Lv.{data.level}</span><RankBadge rank={data.rank} /></div>
        <div className={`${compact ? "w-24" : "w-28 sm:w-36"} mt-1`}><XPBar xpIntoLevel={data.xpIntoLevel} xpForNextLevel={data.xpForNextLevel} segments={8} /></div>
      </div>
      <span className="whitespace-nowrap font-mono text-[11px] text-gold-400">{data.totalXP.toLocaleString()} XP</span>
      <StreakDisplay currentStreak={data.currentStreak} longestStreak={data.longestStreak} />
    </div>
  );
}
