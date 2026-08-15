import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { useToast } from "./ToastProvider";
import type { Badge } from "../../types/api";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSound } from "../ui/SoundProvider";

export function ToastRenderer() {
  const { toasts, dismiss } = useToast();
  const reduced = useReducedMotion();
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {reduced ? (
        toasts.map((t) => <ToastItem key={t.id} toast={t} onDone={() => dismiss(t.id)} />)
      ) : (
        <AnimatePresence>
          {toasts.map((t) => <ToastItem key={t.id} toast={t} onDone={() => dismiss(t.id)} />)}
        </AnimatePresence>
      )}
    </div>
  );
}

function ToastItem({ toast, onDone }: { toast: { id: string; variant: string; data: Record<string, any> }; onDone: () => void }) {
  const [done, setDone] = useState(false);
  const reduced = useReducedMotion();
  const sound = useSound();
  useEffect(() => {
    if (toast.variant === "badge") confetti({ particleCount: 80, spread: 70, origin: { x: 0.5, y: 0.3 }, colors: ["#f0c040","#fad464","#c9a030","#fff"] });
  }, [toast.variant]);
  useEffect(() => {
    if (toast.variant === "levelup") { sound.playLevelUp(); }
    if (toast.variant === "xp" && toast.data.reason?.toLowerCase().includes("block")) { sound.playBlockComplete(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.variant]);
  useEffect(() => { const t = setTimeout(() => setDone(true), toast.variant === "levelup" ? 3000 : 5000); return () => clearTimeout(t); }, [toast.variant]);
  useEffect(() => { if (reduced && done) onDone(); }, [done, reduced, onDone]);

  if (toast.variant === "levelup") {
    return reduced ? (
      <div className="fixed inset-0 z-100 flex items-center justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-2">
          <span className="text-5xl font-display font-bold text-gold-400 drop-shadow-lg">LEVEL UP!</span>
          <span className="text-2xl font-mono text-gold-500">Lv.{toast.data.level} — {toast.data.rank}</span>
        </div>
      </div>
    ) : (
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={done ? { opacity: 0 } : { opacity: 1, scale: 1 }} transition={done ? { duration: 0.3, ease: "easeOut" } : undefined} onAnimationComplete={() => done && onDone()} className="fixed inset-0 z-100 flex items-center justify-center pointer-events-none">
        <motion.div className="flex flex-col items-center gap-2" animate={{ scale: [0.8, 1.15, 1], opacity: [0, 1, 0] }} transition={{ duration: 2.5, ease: "easeOut" }}>
          <span className="text-5xl font-display font-bold text-gold-400 drop-shadow-lg">LEVEL UP!</span>
          <span className="text-2xl font-mono text-gold-500">Lv.{toast.data.level} — {toast.data.rank}</span>
        </motion.div>
      </motion.div>
    );
  }

  const cls: Record<string, string> = { xp: "border-gold-500 bg-surface-800", badge: "border-yellow-400 bg-surface-800", streak: "border-coral-400 bg-surface-800", error: "border-red-500 bg-surface-800" };
  const message = toast.variant === "error" || !(toast.variant in cls) ? String(toast.data.message ?? "Something went wrong") : null;

  return reduced ? (
    <div className={`pointer-events-auto border-l-4 px-4 py-3 rounded-lg shadow-lg max-w-sm ${cls[toast.variant] ?? "border-surface-600 bg-surface-800"}`}>
      {toast.variant === "xp" && <div className="flex items-center gap-2"><span className="text-gold-400 font-mono font-bold text-lg">+{toast.data.amount} XP</span><span className="text-slate-400 text-xs truncate">{toast.data.reason}</span></div>}
      {toast.variant === "badge" && <div className="flex items-center gap-2"><span className="text-2xl">{(toast.data.badge as Badge)?.icon ?? "🏅"}</span><div><p className="text-white font-semibold text-sm">{(toast.data.badge as Badge)?.name} unlocked!</p><p className="text-gold-400 text-xs font-mono">+{toast.data.xpAwarded} XP</p></div></div>}
      {toast.variant === "streak" && <div className="flex items-center gap-2"><span className="text-lg">🔥</span><span className="text-coral-400 font-mono font-bold">{toast.data.currentStreak}-day streak!</span></div>}
      {message && <p className="text-sm text-coral-400">{message}</p>}
    </div>
  ) : (
    <motion.div initial={{ opacity: 0, x: 80 }} animate={done ? { opacity: 0, x: 80 } : { opacity: 1, x: 0 }} transition={done ? { duration: 0.25, ease: "easeOut" } : undefined} exit={{ opacity: 0, x: 80 }} onAnimationComplete={() => done && onDone()} className={`pointer-events-auto border-l-4 px-4 py-3 rounded-lg shadow-lg max-w-sm ${cls[toast.variant] ?? "border-surface-600 bg-surface-800"}`}>
      {toast.variant === "xp" && <div className="flex items-center gap-2"><span className="text-gold-400 font-mono font-bold text-lg">+{toast.data.amount} XP</span><span className="text-slate-400 text-xs truncate">{toast.data.reason}</span></div>}
      {toast.variant === "badge" && <div className="flex items-center gap-2"><span className="text-2xl">{(toast.data.badge as Badge)?.icon ?? "🏅"}</span><div><p className="text-white font-semibold text-sm">{(toast.data.badge as Badge)?.name} unlocked!</p><p className="text-gold-400 text-xs font-mono">+{toast.data.xpAwarded} XP</p></div></div>}
      {toast.variant === "streak" && <div className="flex items-center gap-2"><span className="text-lg">🔥</span><span className="text-coral-400 font-mono font-bold">{toast.data.currentStreak}-day streak!</span></div>}
      {message && <p className="text-sm text-coral-400">{message}</p>}
    </motion.div>
  );
}
