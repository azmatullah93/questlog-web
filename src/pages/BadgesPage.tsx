import { motion } from "framer-motion";
import { useBadges, useStats } from "../hooks/useData";
import { TIER_COLORS } from "../config/game";
import type { Badge } from "../types/api";
import { SkeletonCard, SkeletonGrid } from "../components/ui/Skeleton";
import { PageHeader } from "../components/layout/PageHeader";

const TIER_ORDER = ["BRONZE", "SILVER", "GOLD", "PLATINUM"];

export default function BadgesPage() {
  const { data, isPending } = useBadges();
  const { data: stats } = useStats();

  if (isPending) return (
    <div className="space-y-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <SkeletonCard className="h-6 w-24 mb-3" />
          <SkeletonGrid cols={4} rows={1} />
        </div>
      ))}
    </div>
  );
  if (!data) return <div className="text-center py-16"><p className="text-slate-400 text-lg mb-2">🏅 No badges in your collection yet, brave one.</p><p className="text-slate-500 text-sm">Complete quests, maintain your streak, and master skills to unlock achievements.</p></div>;

  return (
    <div className="space-y-8">
      <PageHeader title="Badges" description="Achievements you unlock automatically as you log progress, with nothing to claim manually." />
      {TIER_ORDER.map((tier) => {
        const badges = (data[tier] ?? []) as Badge[];
        return (
          <div key={tier}>
            <h3 className={`text-lg font-display font-semibold mb-3 ${TIER_COLORS[tier]?.split(" ")[0] ?? "text-slate-400"}`}>
              {tier} <span className="text-xs font-mono text-slate-500 ml-2">{badges.filter((b) => b.unlocked).length}/{badges.length}</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {badges.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} stats={stats} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BadgeCard({ badge, stats }: { badge: Badge; stats: any }) {
  const unlocked = badge.unlocked;

  return (
    <motion.div
      whileInView={{ scale: unlocked ? [0.95, 1.05, 1] : 1, opacity: unlocked ? [0, 1] : 1 }}
      className={`bg-surface-800 border rounded-xl p-4 transition-all ${unlocked ? "border-surface-600" : `border-surface-700 opacity-50 grayscale`}`}
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl">{badge.icon}</span>
        <div className="flex-1 min-w-0">
          <h4 className={`font-display font-semibold text-sm ${unlocked ? "text-white" : "text-slate-500"}`}>{badge.name}</h4>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{badge.description}</p>
          {unlocked && badge.unlockedAt && (
            <p className="text-[10px] font-mono text-teal-400 mt-2">Unlocked {new Date(badge.unlockedAt).toLocaleDateString()}</p>
          )}
        </div>
      </div>
      {/* Near-miss progress */}
      {!unlocked && badge.ruleType === "THRESHOLD" && stats && (() => {
        const cfg = badge.ruleConfig as any;
        const metric = cfg?.stat ?? cfg?.metric;
        const threshold = cfg?.value ?? cfg?.threshold;
        if (!metric || !threshold) return null;
        const current = metric === "totalXP" ? stats.totalXP : metric === "currentStreak" ? stats.currentStreak : metric === "totalBlockCompletions" ? stats.daysLogged : stats.countersAllTime?.[metric] ?? 0;
        if (current === 0) return null;
        const pct = Math.min(current / threshold, 1);
        return (
          <div className="mt-3">
            <div className="flex justify-between text-[10px] font-mono text-slate-600 mb-1"><span>{current}</span><span>{threshold}</span></div>
            <div className="h-1 rounded-full bg-surface-700 overflow-hidden">
              <motion.div className="h-full bg-gold-500" initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.8 }} />
            </div>
          </div>
        );
      })()}
    </motion.div>
  );
}
