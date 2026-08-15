import { createContext, useContext, useCallback, useRef } from "react";
import { useUIStore } from "../../lib/store";

interface SoundCtx {
  playBlockComplete: () => void;
  playLevelUp: () => void;
}

const SoundContext = createContext<SoundCtx>({
  playBlockComplete: () => {},
  playLevelUp: () => {},
});

export function useSound() {
  return useContext(SoundContext);
}

function createAudioContext(): AudioContext | null {
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = "sine",
  gain: number = 0.3,
) {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(gain, startTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const ctxRef = useRef<AudioContext | null>(null);

  const ensureCtx = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = createAudioContext();
    }
    if (ctxRef.current && ctxRef.current.state === "suspended") {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const playBlockComplete = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseGain = 0.2;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(baseGain, now + 0.01);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    master.connect(ctx.destination);
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now);
    osc1.connect(master);
    osc1.start(now);
    osc1.stop(now + 0.35);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1320, now + 0.06);
    osc2.connect(master);
    osc2.start(now + 0.06);
    osc2.stop(now + 0.4);
  }, [soundEnabled, ensureCtx]);

  const playLevelUp = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      playTone(ctx, freq, now + i * 0.15, 0.35, "sine", 0.18);
      playTone(ctx, freq, now + i * 0.15, 0.35, "triangle", 0.08);
    });
  }, [soundEnabled, ensureCtx]);

  return (
    <SoundContext.Provider value={{ playBlockComplete, playLevelUp }}>
      {children}
    </SoundContext.Provider>
  );
}
