import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2, LogOut } from "lucide-react";
import { BrainLogo } from "@/components/BrainLogo";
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

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-black p-8 text-foreground">
      <BrainLogo size="lg" />
      <p className="text-sm text-neutral-400">{user.email}</p>
      <Button variant="outline" onClick={handleLogout} className="cursor-pointer">
        <LogOut className="size-4" />
        Sign out
      </Button>
    </main>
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
