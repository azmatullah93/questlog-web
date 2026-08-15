import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { setToastListener } from "../../lib/toastBus";

export interface Toast { id: string; variant: string; data: Record<string, any>; }
interface Ctx { toasts: Toast[]; push: (variant: string, data: Record<string, any>) => void; dismiss: (id: string) => void; }
export const ToastCtx = createContext<Ctx>({ toasts: [], push: () => {}, dismiss: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((variant: string, data: Record<string, any>) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((p) => [...p, { id, variant, data }]);
  }, []);
  const dismiss = useCallback((id: string) => setToasts((p) => p.filter((t) => t.id !== id)), []);
  useEffect(() => {
    setToastListener(push);
    return () => setToastListener(null);
  }, [push]);
  return <ToastCtx.Provider value={{ toasts, push, dismiss }}>{children}</ToastCtx.Provider>;
}

export function useToast() { return useContext(ToastCtx); }
