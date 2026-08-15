import { Outlet } from "react-router-dom";
import { AppNavbar } from "./AppNavbar";
import { useWebSocket } from "../../hooks/useWebSocket";
import { ToastRenderer } from "../toast/Toast";

export function AppShell() {
  useWebSocket(true);

  return (
    <div className="min-h-screen bg-surface-900">
      <AppNavbar />
      <main className="mx-auto w-full max-w-[1180px] px-4 py-6 pb-10 sm:px-6">
        <Outlet />
      </main>
      <ToastRenderer />
    </div>
  );
}
