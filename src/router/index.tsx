import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, getToken, setToken } from "../lib/api";
import { AppShell } from "../components/layout/AppShell";
import { ErrorBoundary } from "../components/ui/ErrorBoundary";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import HomePage from "../pages/HomePage";
import LearningPathPage from "../pages/LearningPathPage";
import BadgesPage from "../pages/BadgesPage";
import BossBattlesPage from "../pages/BossBattlesPage";
import ImportsPage from "../pages/ImportsPage";
import StatsPage from "../pages/StatsPage";
import SettingsPage from "../pages/SettingsPage";

function ProtectedRoute() {
  const token = getToken();
  const [checking, setChecking] = useState(!!token);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.stats.summary()
      .then(() => setOk(true))
      .catch(() => { setToken(null); setOk(false); })
      .finally(() => setChecking(false));
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;
  if (checking) return <div className="flex min-h-screen items-center justify-center bg-surface-900"><div className="h-10 w-10 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" /></div>;
  if (!ok) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function GuestRoute() {
  if (getToken()) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<ErrorBoundary><LoginPage /></ErrorBoundary>} />
          <Route path="/register" element={<ErrorBoundary><RegisterPage /></ErrorBoundary>} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<ErrorBoundary><HomePage /></ErrorBoundary>} />
            <Route path="learning-path" element={<ErrorBoundary><LearningPathPage /></ErrorBoundary>} />
            <Route path="curriculum" element={<Navigate to="/learning-path" replace />} />
            <Route path="skill-trees" element={<Navigate to="/learning-path" replace />} />
            <Route path="badges" element={<ErrorBoundary><BadgesPage /></ErrorBoundary>} />
            <Route path="boss-battles" element={<ErrorBoundary><BossBattlesPage /></ErrorBoundary>} />
            <Route path="imports" element={<ErrorBoundary><ImportsPage /></ErrorBoundary>} />
            <Route path="stats" element={<ErrorBoundary><StatsPage /></ErrorBoundary>} />
            <Route path="settings" element={<ErrorBoundary><SettingsPage /></ErrorBoundary>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
