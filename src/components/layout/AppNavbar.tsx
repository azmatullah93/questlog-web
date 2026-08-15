import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { useLogout } from "../../hooks/useAuth";
import { Sheet } from "../ui/Sheet";
import { HUDHeader } from "./HUDHeader";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "⌂" },
  { to: "/learning-path", label: "Learning Path", icon: "⌁" },
  { to: "/badges", label: "Badges", icon: "✦" },
  { to: "/boss-battles", label: "Boss Battle", icon: "⚔" },
  { to: "/imports", label: "Imports", icon: "↥" },
  { to: "/stats", label: "Stats", icon: "▥" },
] as const;

export function AppNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();

  useEffect(() => {
    if (!profileOpen) return;
    const close = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  const goTo = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-surface-700 bg-surface-800/95 shadow-lg backdrop-blur">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <div className="flex min-h-[68px] items-center gap-3">
          <button type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-slate-300 hover:bg-surface-700 focus-visible:ring-2 focus-visible:ring-gold-400 md:hidden">☰</button>
          <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-2 font-display font-bold text-gold-400 hover:bg-gold-500/10 focus-visible:ring-2 focus-visible:ring-gold-400" onClick={() => setMobileOpen(false)}>
            <span aria-hidden="true" className="text-lg">⚔</span><span className="hidden sm:inline">QuestLog</span>
          </Link>
          <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => <DesktopNavItem key={item.to} item={item} />)}
          </nav>
          <div className="hidden min-w-0 flex-1 md:block"><HUDHeader compact /></div>
          <div ref={profileRef} className="relative ms-auto">
            <button type="button" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => setProfileOpen((value) => !value)} className="flex min-h-11 items-center gap-2 rounded-lg border border-surface-600 bg-surface-900/60 px-3 text-sm text-slate-200 hover:border-gold-500/60 focus-visible:ring-2 focus-visible:ring-gold-400"><span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-500 text-xs font-bold text-surface-950">A</span><span className="hidden lg:inline">Profile</span><span aria-hidden="true" className="text-slate-500">⌄</span></button>
            {profileOpen && <div role="menu" className="absolute end-0 top-14 w-48 rounded-xl border border-surface-600 bg-surface-800 p-2 shadow-2xl"><button type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/settings"); }} className="flex min-h-11 w-full items-center rounded-lg px-3 text-start text-sm text-slate-200 hover:bg-surface-700 focus-visible:ring-2 focus-visible:ring-gold-400">Settings</button><button type="button" role="menuitem" disabled={logout.isPending} onClick={() => logout.mutate()} className="flex min-h-11 w-full items-center rounded-lg px-3 text-start text-sm text-coral-400 hover:bg-coral-400/10 focus-visible:ring-2 focus-visible:ring-coral-400">{logout.isPending ? "Signing out..." : "Sign out"}</button></div>}
          </div>
        </div>
        <div className="border-t border-surface-700/70 py-2 md:hidden"><HUDHeader compact /></div>
      </div>
      <Sheet open={mobileOpen} title="Navigation" onClose={() => setMobileOpen(false)}>
        <nav aria-label="Mobile navigation" className="space-y-2">
          {NAV_ITEMS.map((item) => <button key={item.to} type="button" onClick={() => goTo(item.to)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-start text-sm font-medium ${location.pathname === item.to ? "bg-gold-500/15 text-gold-400" : "text-slate-300 hover:bg-surface-700"}`}><span aria-hidden="true" className="w-6 text-center text-lg">{item.icon}</span>{item.label}</button>)}
          <div className="my-4 border-t border-surface-700" />
          <button type="button" onClick={() => goTo("/settings")} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-start text-sm text-slate-300 hover:bg-surface-700"><span aria-hidden="true" className="w-6 text-center">⚙</span>Settings</button>
        </nav>
      </Sheet>
    </header>
  );
}

function DesktopNavItem({ item }: { item: (typeof NAV_ITEMS)[number] }) {
  return <NavLink end={item.to === "/"} to={item.to} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-2 rounded-lg border-b-2 px-3 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-gold-400 ${isActive ? "border-gold-400 bg-gold-500/15 text-gold-400" : "border-transparent text-slate-400 hover:bg-surface-700 hover:text-white"}`}><span aria-hidden="true" className="text-base">{item.icon}</span>{item.label}</NavLink>;
}
