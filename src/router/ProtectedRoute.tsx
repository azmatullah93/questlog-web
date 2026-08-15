import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../lib/api";
import { useStats } from "../hooks/useData";
import { useEffect } from "react";
import { setToken } from "../lib/api";

export function ProtectedRoute() {
  const token = getToken();
  const stats = useStats();

  useEffect(() => {
    if (stats.isError) {
      setToken(null);
    }
  }, [stats.isError]);

  if (!token) return <Navigate to="/login" replace />;

  if (stats.isPending && token) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface-900">
        <div className="w-10 h-10 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <Outlet />;
}

export function GuestRoute() {
  const token = getToken();
  if (token) return <Navigate to="/" replace />;
  return <Outlet />;
}
