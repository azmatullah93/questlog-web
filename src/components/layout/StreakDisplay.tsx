export function StreakDisplay({ currentStreak, longestStreak }: { currentStreak: number; longestStreak: number }) {
  return <div className="flex items-center gap-1.5 font-mono text-sm"><span className="text-base">🔥</span><span className="text-gold-400 font-semibold">{currentStreak}</span><span className="text-surface-600">/</span><span className="text-slate-500 text-xs">{longestStreak}</span></div>;
}
