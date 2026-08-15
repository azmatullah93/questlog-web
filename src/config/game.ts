export const XP_PER_LEVEL = 250;

export const RANK_TIERS = [
  { name: "Recruit", minLevel: 1 },
  { name: "Squire", minLevel: 5 },
  { name: "Knight", minLevel: 10 },
  { name: "Paladin", minLevel: 20 },
  { name: "Archmage", minLevel: 35 },
  { name: "Hero", minLevel: 50 },
  { name: "Legend", minLevel: 75 },
  { name: "Demigod", minLevel: 100 },
];

export function getRankTier(level: number): string {
  const rev = [...RANK_TIERS].reverse();
  return rev.find((t) => level >= t.minLevel)?.name ?? "Recruit";
}

export const BADGE_TIER_XP: Record<string, number> = {
  BRONZE: 25, SILVER: 50, GOLD: 100, PLATINUM: 250,
};

export const TIER_COLORS: Record<string, string> = {
  BRONZE: "text-amber-400 border-amber-600",
  SILVER: "text-slate-300 border-slate-400",
  GOLD: "text-gold-400 border-gold-500",
  PLATINUM: "text-teal-300 border-teal-400",
};

export const CATEGORY_COLORS: Record<string, string> = {
  DSA: "teal-400",
  BUILD: "teal-500",
  STACK_LEARNING: "violet-400",
  NETWORKING: "coral-400",
  JOB_SEARCH: "rose-400",
  KICKOFF: "amber-400",
  BONUS: "amber-400",
  MEAL: "emerald-400",
  BREAK: "emerald-400",
};
