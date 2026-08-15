import { motion } from "framer-motion";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export function XPRing({ level, xpIntoLevel, xpForNextLevel, size = 80, strokeWidth = 6 }: { level: number; xpIntoLevel: number; xpForNextLevel: number; size?: number; strokeWidth?: number }) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const pct = xpForNextLevel > 0 ? Math.min(xpIntoLevel / xpForNextLevel, 1) : 0;
  const reduced = useReducedMotion();
  const offset = c * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="xp-ring" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f0c040"/><stop offset="100%" stopColor="#fad464"/>
          </linearGradient>
        </defs>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth}/>
        {reduced ? (
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="url(#xp-ring)" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset} />
        ) : (
          <motion.circle cx={size/2} cy={size/2} r={r} fill="none" stroke="url(#xp-ring)" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: offset }} transition={{ duration: 0.8, ease: "easeOut" }}/>
        )}
      </svg>
      <span className="absolute font-display font-bold text-gold-400" style={{ fontSize: size*0.3 }}>{level}</span>
    </div>
  );
}
