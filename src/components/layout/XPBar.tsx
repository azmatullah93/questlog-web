import { motion } from "framer-motion";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export function XPBar({ xpIntoLevel, xpForNextLevel, segments = 10 }: { xpIntoLevel: number; xpForNextLevel: number; segments?: number }) {
  const pct = xpForNextLevel > 0 ? Math.min(xpIntoLevel / xpForNextLevel, 1) : 0;
  const filled = Math.floor(pct * segments);
  const partial = pct * segments - filled;
  const reduced = useReducedMotion();
  return (
    <div className="flex gap-[2px]" role="progressbar" aria-valuenow={xpIntoLevel} aria-valuemax={xpForNextLevel}>
      {Array.from({ length: segments }).map((_, i) => {
        const scale = i < filled ? 1 : i === filled && partial > 0 ? partial : 0;
        return (
          <div key={i} className="h-2 rounded-sm flex-1 bg-surface-600 overflow-hidden">
            {reduced ? (
              <div className="h-full bg-gold-500" style={{ width: `${scale * 100}%` }} />
            ) : (
              <motion.div className="h-full bg-gold-500" initial={{ scaleX: 0 }} animate={{ scaleX: scale }} transition={{ duration: 0.6, ease: "easeOut", delay: i * 0.03 }} style={{ transformOrigin: "left" }}/>
            )}
          </div>
        );
      })}
    </div>
  );
}
