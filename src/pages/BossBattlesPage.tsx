import { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { useBossCurrent, useBossHistory, useTimeseries } from "../hooks/useData";
import { api } from "../lib/api";
import { useQueryClient } from "@tanstack/react-query";
import type { BossBattle } from "../types/api";
import { SkeletonCard, SkeletonBar, SkeletonLine } from "../components/ui/Skeleton";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { PageHeader } from "../components/layout/PageHeader";

export default function BossBattlesPage() {
  const qc = useQueryClient();
  const { data: current, isPending: cl } = useBossCurrent();
  const { data: history, isPending: historyPending } = useBossHistory();
  const { data: timeseries } = useTimeseries(7);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [xp, setXp] = useState(500);
  const reduced = useReducedMotion();

  const thisWeekBlocks = timeseries?.reduce((s, d) => s + d.blocksCompleted, 0) ?? 0;
  const weekTarget = 35; // arbitrary visual max

  const createBattle = async () => {
    await api.bossBattles.create({ title, description: desc, xpReward: xp });
    setCreating(false); setTitle(""); setDesc(""); setXp(500);
    qc.invalidateQueries({ queryKey: ["bossBattles"] });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Boss Battle" description="Set one weekly challenge, then defeat it with consistent progress." actions={!current ? <button type="button" onClick={() => setCreating(true)} className="min-h-11 rounded-lg bg-gold-500/15 px-4 text-sm font-semibold text-gold-400 hover:bg-gold-500/25">New boss</button> : undefined} />

      {/* Create form */}
      {creating && (
        <div className="bg-surface-800 border border-surface-700 rounded-xl p-4 space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Boss name..." className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white text-sm" />
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description..." className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-slate-300 text-sm min-h-[60px]" />
          <div className="flex gap-2">
            <input type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} className="w-24 bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-gold-400 font-mono text-sm" />
            <button onClick={createBattle} className="px-4 py-2 bg-gold-500 text-surface-900 font-semibold text-sm rounded-lg">Summon Boss</button>
            <button onClick={() => setCreating(false)} className="px-4 py-2 text-slate-400 text-sm">Cancel</button>
          </div>
        </div>
      )}

      {cl ? (
        <div className="space-y-6">
          <SkeletonCard><SkeletonLine width="w-1/3" /><SkeletonBar className="w-full mt-2" /><SkeletonLine width="w-1/2" className="mt-4" /></SkeletonCard>
          <SkeletonCard><SkeletonLine width="w-1/4" /><SkeletonLine width="w-full" /></SkeletonCard>
        </div>
      ) : null}

      {/* Current battle */}
      {current ? (reduced ? (
        <div className="bg-surface-800 border-2 border-gold-500/30 rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-xs font-mono text-gold-400 uppercase tracking-wider mb-1">WEEKLY BOSS</p>
              <h3 className="text-2xl font-display font-bold text-white">🐉 {current.title}</h3>
              <p className="text-slate-400 text-sm mt-1">{current.description}</p>
              <p className="font-mono text-gold-400 mt-2">+{current.xpReward} XP Reward</p>
            </div>
            <span className="text-5xl">🐉</span>
          </div>
          <div className="mb-4">
            <div className="flex justify-between text-xs font-mono text-slate-500 mb-1">
              <span>Weekly Progress: {thisWeekBlocks} blocks</span>
              <span>Target: {weekTarget}</span>
            </div>
            <div className="h-3 rounded-full bg-surface-700 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-coral-400 to-gold-500" style={{ width: `${Math.min((thisWeekBlocks / weekTarget) * 100, 100)}%` }} />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={async () => { await api.bossBattles.complete(current.id); confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } }); qc.invalidateQueries({ queryKey: ["bossBattles","stats"] }); }} className="flex-1 px-4 py-3 bg-teal-500/20 text-teal-400 font-bold rounded-lg border border-teal-500/30 hover:bg-teal-500/30 transition-colors text-lg">⚔️ VICTORY</button>
            <button onClick={async () => { await api.bossBattles.fail(current.id); qc.invalidateQueries({ queryKey: ["bossBattles"] }); }} className="flex-1 px-4 py-3 bg-coral-400/10 text-coral-400 font-bold rounded-lg border border-coral-400/20 hover:bg-coral-400/20 transition-colors text-lg">🏃 FLEE</button>
          </div>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-surface-800 border-2 border-gold-500/30 rounded-xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-xs font-mono text-gold-400 uppercase tracking-wider mb-1">WEEKLY BOSS</p>
              <h3 className="text-2xl font-display font-bold text-white">🐉 {current.title}</h3>
              <p className="text-slate-400 text-sm mt-1">{current.description}</p>
              <p className="font-mono text-gold-400 mt-2">+{current.xpReward} XP Reward</p>
            </div>
            <span className="text-5xl">🐉</span>
          </div>
          <div className="mb-4">
            <div className="flex justify-between text-xs font-mono text-slate-500 mb-1">
              <span>Weekly Progress: {thisWeekBlocks} blocks</span>
              <span>Target: {weekTarget}</span>
            </div>
            <div className="h-3 rounded-full bg-surface-700 overflow-hidden">
              <motion.div className="h-full bg-gradient-to-r from-coral-400 to-gold-500" initial={{ width: 0 }} animate={{ width: `${Math.min((thisWeekBlocks / weekTarget) * 100, 100)}%` }} transition={{ duration: 1 }} />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={async () => { await api.bossBattles.complete(current.id); confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } }); qc.invalidateQueries({ queryKey: ["bossBattles","stats"] }); }} className="flex-1 px-4 py-3 bg-teal-500/20 text-teal-400 font-bold rounded-lg border border-teal-500/30 hover:bg-teal-500/30 transition-colors text-lg">⚔️ VICTORY</button>
            <button onClick={async () => { await api.bossBattles.fail(current.id); qc.invalidateQueries({ queryKey: ["bossBattles"] }); }} className="flex-1 px-4 py-3 bg-coral-400/10 text-coral-400 font-bold rounded-lg border border-coral-400/20 hover:bg-coral-400/20 transition-colors text-lg">🏃 FLEE</button>
          </div>
        </motion.div>
      )) : (
        <div className="bg-surface-800 border border-surface-700 rounded-xl p-6 text-center">
          <p className="text-slate-400 text-lg">🐉 No boss battle this week</p>
          <p className="text-slate-500 text-sm mt-1">Challenge yourself — set a weekly goal and turn it into a boss fight!</p>
        </div>
      )}

      {/* History */}
      <div>
        <h3 className="text-sm font-display font-semibold text-slate-300 mb-3 uppercase tracking-wider">Battle History</h3>
        {historyPending ? <SkeletonCard><SkeletonLine width="w-1/2" /><SkeletonLine width="w-full" /></SkeletonCard> : (!history || history.length === 0) ? (
          <p className="text-slate-500 text-xs italic">Your battle record awaits its first entry.</p>
        ) : (
          <div className="space-y-2">
            {history.map((b: BossBattle) => (
              <div key={b.id} className="flex items-center gap-3 p-3 rounded-lg bg-surface-800 border border-surface-700">
                <span className="text-2xl">{b.status === "COMPLETED" ? "✅" : b.status === "FAILED" ? "❌" : "⚔️"}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{b.title}</p>
                  <p className="text-xs text-slate-500">{new Date(b.weekStartDate).toLocaleDateString()} • +{b.xpReward}XP</p>
                </div>
                <span className={`text-xs font-semibold uppercase tracking-wider ${b.status === "COMPLETED" ? "text-teal-400" : b.status === "FAILED" ? "text-coral-400" : "text-gold-400"}`}>{b.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
