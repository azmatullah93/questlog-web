import { create } from "zustand";
import { persist } from "zustand/middleware";

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface UIStore {
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  activeTimer: { blockId: string; startedAt: number } | null;
  startTimer: (blockId: string) => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      selectedDate: today(),
      setSelectedDate: (d) => set({ selectedDate: d }),
      activeTimer: null,
      startTimer: (blockId) =>
        set({ activeTimer: { blockId, startedAt: Date.now() } }),
      pauseTimer: () => set({ activeTimer: null }),
      resetTimer: () => set({ activeTimer: null }),
      soundEnabled: false,
      setSoundEnabled: (v) => set({ soundEnabled: v }),
    }),
    { name: "questlog-ui", partialize: (s) => ({ activeTimer: s.activeTimer, soundEnabled: s.soundEnabled }) },
  ),
);
