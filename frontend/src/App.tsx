import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BrainMark } from "@/components/BrainLogo";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/lib/auth";
import Login from "@/pages/Login";
import Projects from "@/pages/Projects";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-[#f4f4f5] text-neutral-500 dark:bg-black dark:text-neutral-400">
        <Loader2 className="size-5 animate-spin" />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function OverviewPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex items-center gap-3.5">
        <BrainMark className="size-9 shrink-0 text-neutral-950 dark:text-white" />
        <h1 className="text-[28px] leading-none font-medium tracking-[-0.03em] text-neutral-950 dark:text-white">
          Welcome
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[13px] text-neutral-600 dark:text-neutral-400">
        <span>Signed in as</span>
        <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.1] bg-black/[0.03] px-3 py-1 font-mono text-[12px] text-neutral-800 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-neutral-200">
          {user.email}
        </span>
        <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-orange-700 uppercase dark:border-orange-500/25 dark:text-orange-300">
          {user.role.replace("_", " ")}
        </span>
      </div>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-2">
      <h1 className="text-[24px] leading-tight font-medium tracking-[-0.025em] text-neutral-950 dark:text-white">
        {title}
      </h1>
      <p className="text-[14px] text-neutral-600 dark:text-neutral-400">
        This section is not wired up yet.
      </p>
    </div>
  );
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <OverviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/projects"
          element={
            <RequireAuth>
              <Projects />
            </RequireAuth>
          }
        />
        <Route
          path="/ecosystem"
          element={
            <RequireAuth>
              <PlaceholderPage title="Ecosystem" />
            </RequireAuth>
          }
        />
        <Route
          path="/alerts"
          element={
            <RequireAuth>
              <PlaceholderPage title="Alerts" />
            </RequireAuth>
          }
        />
        <Route
          path="/audit"
          element={
            <RequireAuth>
              <PlaceholderPage title="Audit Logs" />
            </RequireAuth>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAuth>
              <PlaceholderPage title="Settings" />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
