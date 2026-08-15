import { useEffect, useRef } from "react";
import { connectWS, disconnectWS, onWSEvent } from "../lib/websocket";
import { getToken } from "../lib/api";
import { useToast } from "../components/toast/ToastProvider";

export function useWebSocket(enabled: boolean) {
  const { push } = useToast();
  const pushRef = useRef(push); pushRef.current = push;

  useEffect(() => {
    if (!enabled) return;
    const token = getToken();
    if (!token) return;
    connectWS(token);
    const unsubs = [
      onWSEvent("xp-gained", (d) => pushRef.current("xp", d)),
      onWSEvent("badge-unlocked", (d) => pushRef.current("badge", d)),
      onWSEvent("streak-updated", (d) => pushRef.current("streak", d)),
    ];
    return () => { unsubs.forEach((u) => u()); disconnectWS(); };
  }, [enabled]);
}
