import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2, LogOut } from "lucide-react";
import { BrainLogo, BrainMark } from "@/components/BrainLogo";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/lib/auth";
import { notify } from "@/lib/notify";
import Login from "@/pages/Login";

function ProtectedHome() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-black text-neutral-400">
        <Loader2 className="size-5 animate-spin" />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  function handleLogout() {
    logout();
    notify.info("Signed out");
  }

  const displayName = user.name?.trim() || user.email;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex min-h-svh flex-col bg-black text-white">
      {/* Outer top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 sm:px-5">
        <BrainLogo size="sm" />

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-xs font-medium text-neutral-200"
              aria-hidden="true"
            >
              {initial}
            </span>
            <span className="max-w-[200px] truncate text-[13px] text-neutral-400">
              {user.email}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="h-8 cursor-pointer rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 text-[12px] text-neutral-300 hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white"
          >
            <LogOut className="size-3.5" />
            Sign out
          </Button>
        </div>
      </header>

      {/* Inset rounded-corner workspace box */}
      <div className="flex flex-1 px-2.5 pb-2.5 sm:px-3.5 sm:pb-3.5">
        <main className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0f11]">
          <div
            className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.06)_0%,transparent_70%)] blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-1 flex-col overflow-y-auto px-6 py-10 sm:px-10 sm:py-12">
            <div className="mx-auto w-full max-w-5xl space-y-6">
              <div className="flex items-center gap-3.5">
                <BrainMark className="size-9 shrink-0" />
                <h1 className="text-[28px] leading-none font-medium tracking-[-0.03em] text-white">
                  Welcome
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[13px] text-neutral-400">
                <span>Signed in as</span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 font-mono text-[12px] text-neutral-200">
                  {user.email}
                </span>
                <span className="inline-flex items-center rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-orange-300 uppercase">
                  {user.role.replace("_", " ")}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedHome />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
