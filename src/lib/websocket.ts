import { io, type Socket } from "socket.io-client";
import { queryClient } from "./queryClient";

let socket: Socket | null = null;
const listeners = new Map<string, Set<(d: any) => void>>();

export function connectWS(token: string): Socket {
  if (socket?.connected) return socket;
  socket = io(import.meta.env.VITE_WS_URL, {
    auth: { token },
    transports: ["websocket"],
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
  socket.on("connect", () => {
    queryClient.invalidateQueries({ queryKey: ["stats"] });
  });
  socket.on("xp-gained", (d) => {
    queryClient.invalidateQueries({ queryKey: ["stats"] });
    notify("xp-gained", d);
  });
  socket.on("badge-unlocked", (d) => {
    queryClient.invalidateQueries({ queryKey: ["badges", "stats"] });
    notify("badge-unlocked", d);
  });
  socket.on("streak-updated", (d) => {
    queryClient.invalidateQueries({ queryKey: ["stats"] });
    notify("streak-updated", d);
  });
  socket.on("block-completed", (d) => {
    queryClient.invalidateQueries({ queryKey: ["dailyLog", "stats"] });
    notify("block-completed", d);
  });
  socket.on("learning-progress", () => {
    queryClient.invalidateQueries({ queryKey: ["learningPath"] });
    queryClient.invalidateQueries({ queryKey: ["dailyLog"] });
    queryClient.invalidateQueries({ queryKey: ["badges"] });
    queryClient.invalidateQueries({ queryKey: ["stats"] });
  });
  return socket;
}
export function disconnectWS() {
  socket?.disconnect();
  socket = null;
}
export function onWSEvent(ev: string, cb: (d: any) => void) {
  if (!listeners.has(ev)) listeners.set(ev, new Set());
  listeners.get(ev)!.add(cb);
  return () => listeners.get(ev)?.delete(cb);
}
function notify(ev: string, data: any) {
  listeners.get(ev)?.forEach((cb) => cb(data));
}
