import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Network,
  ScrollText,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { BrainLogo } from "@/components/BrainLogo";
import { listProjects, PROJECTS_CHANGED_EVENT } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { useTheme } from "@/lib/theme";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/ecosystem", label: "Ecosystem", icon: Network },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/audit", label: "Audit Logs", icon: ScrollText },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const SIDEBAR_STORAGE_KEY = "brain_sidebar_collapsed";

function readInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const TOOLTIP_CLASS =
  "pointer-events-none absolute top-1/2 left-full z-50 ml-3 flex -translate-x-1 -translate-y-1/2 items-center whitespace-nowrap rounded-md border border-black/[0.1] bg-white px-2.5 py-1.5 text-[12px] leading-none font-medium text-neutral-900 opacity-0 shadow-lg shadow-black/10 transition-all duration-150 before:absolute before:top-1/2 before:-left-[5px] before:size-2 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-black/[0.1] before:bg-white before:content-[''] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 dark:border-white/[0.12] dark:bg-[#141518] dark:text-neutral-100 dark:shadow-xl dark:shadow-black/75 dark:before:border-white/[0.12] dark:before:bg-[#141518]";

const NAV_TOOLTIP_CLASS =
  "pointer-events-none absolute top-full left-1/2 z-50 mt-2 flex -translate-x-1/2 translate-y-0.5 flex-col items-center whitespace-nowrap rounded-md border border-black/[0.1] bg-white px-2.5 py-1.5 text-[11px] leading-none font-medium text-neutral-900 opacity-0 shadow-lg shadow-black/10 transition-all duration-150 before:absolute before:-top-[5px] before:left-1/2 before:size-2 before:-translate-x-1/2 before:rotate-45 before:border-t before:border-l before:border-black/[0.1] before:bg-white before:content-[''] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:border-white/[0.12] dark:bg-[#141518] dark:text-neutral-100 dark:shadow-xl dark:shadow-black/75 dark:before:border-white/[0.12] dark:before:bg-[#141518]";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, logout, loggingOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(() => pathname.startsWith("/projects"));
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const isDark = theme === "dark";

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(term));
  }, [query]);

  // Persist sidebar collapsed state across refreshes
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage errors (e.g., private browsing restrictions)
    }
  }, [collapsed]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  // Focus search on "/" or Cmd/Ctrl+K
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "/" && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    if (!searchOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!searchContainerRef.current?.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  // Close notifications popover on outside click or Escape
  useEffect(() => {
    if (!notificationsOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!notificationsRef.current?.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setNotificationsOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notificationsOpen]);

  // Close account menu on outside click or Escape
  useEffect(() => {
    if (!accountOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!accountRef.current?.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAccountOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  // Close popovers on route change
  useEffect(() => {
    setNotificationsOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  const refreshProjects = useCallback(async () => {
    if (!user) return;
    try {
      const data = await listProjects();
      setProjects(data);
    } catch {
      // Keep previous list if background refresh fails
    } finally {
      setProjectsLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    void refreshProjects();
    function onProjectsChanged() {
      void refreshProjects();
    }
    window.addEventListener(PROJECTS_CHANGED_EVENT, onProjectsChanged);
    return () => window.removeEventListener(PROJECTS_CHANGED_EVENT, onProjectsChanged);
  }, [refreshProjects]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function selectSearchItem(to: string) {
    navigate(to);
    setQuery("");
    setSearchOpen(false);
    searchInputRef.current?.blur();
  }

  async function handleLogout() {
    if (loggingOut) return;
    await logout();
    notify.info("Signed out");
  }

  const displayName = user?.name?.trim() || user?.email || "";
  const initial = displayName.charAt(0).toUpperCase() || "?";
  const roleLabel = user?.role ? user.role.replace(/_/g, " ") : "";

  const topProjects = projects.slice(0, 5);

  function renderNavLinks(isCompact: boolean, onSelect?: () => void) {
    return (
      <nav aria-label="Primary" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
          const isProjects = to === "/projects";

          if (isProjects && !isCompact) {
            const isProjectsActive = pathname.startsWith("/projects");
            return (
              <div key={to} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    setProjectsOpen((prev) => !prev);
                    if (!projectsOpen) void refreshProjects();
                  }}
                  aria-expanded={projectsOpen}
                  className={cn(
                    "group relative flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-1.5 text-left text-[13px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:focus-visible:ring-white/25",
                    isProjectsActive
                      ? "bg-black/[0.06] text-neutral-950 dark:bg-white/[0.07] dark:text-white"
                      : "text-neutral-600 hover:bg-black/[0.04] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-neutral-100"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-6.5 shrink-0 items-center justify-center rounded-md transition-colors duration-150",
                      isProjectsActive
                        ? "bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                        : "bg-black/[0.04] text-neutral-600 group-hover:bg-black/[0.08] group-hover:text-neutral-950 dark:bg-white/[0.05] dark:text-neutral-400 dark:group-hover:bg-white/[0.1] dark:group-hover:text-white"
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span className="flex-1 truncate">{label}</span>
                  <ChevronRight
                    aria-hidden="true"
                    className={cn(
                      "mr-1 size-3.5 shrink-0 text-neutral-500 transition-transform duration-150",
                      projectsOpen && "rotate-90"
                    )}
                  />
                </button>

                {projectsOpen && (
                  <div className="mt-1 ml-[19px] flex flex-col gap-0.5 border-l border-black/[0.08] pl-3 dark:border-white/[0.08]">
                    {!projectsLoaded ? (
                      <div className="flex items-center gap-2 px-2 py-1.5 text-[12px] text-neutral-500">
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                        <span>Loading…</span>
                      </div>
                    ) : topProjects.length > 0 ? (
                      <>
                        {topProjects.map((project) => (
                          <NavLink
                            key={project.id}
                            to="/projects"
                            onClick={onSelect}
                            className="flex h-7 items-center gap-2 rounded-md px-2 text-[12px] text-neutral-600 transition-colors hover:bg-black/[0.04] hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-white dark:focus-visible:ring-white/25"
                          >
                            <span
                              className="size-1.5 shrink-0 rounded-full bg-orange-500/80"
                              aria-hidden="true"
                            />
                            <span className="truncate">{project.name}</span>
                          </NavLink>
                        ))}
                        <NavLink
                          to="/projects"
                          onClick={onSelect}
                          className="mt-0.5 flex h-7 items-center justify-between gap-2 rounded-md px-2 text-[12px] font-medium text-orange-600 transition-colors hover:bg-orange-500/10 focus-visible:ring-2 focus-visible:ring-orange-500/30 focus-visible:outline-none dark:text-orange-400"
                        >
                          <span className="truncate">
                            See more{projects.length > 5 ? ` (${projects.length})` : ""}
                          </span>
                          <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
                        </NavLink>
                      </>
                    ) : (
                      <NavLink
                        to="/projects"
                        onClick={onSelect}
                        className="flex h-7 items-center justify-between gap-2 rounded-md px-2 text-[12px] text-neutral-500 transition-colors hover:bg-black/[0.04] hover:text-neutral-950 dark:hover:bg-white/[0.05] dark:hover:text-white"
                      >
                        <span className="truncate">No projects yet</span>
                        <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
                      </NavLink>
                    )}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={isCompact ? label : undefined}
              onClick={onSelect}
              className={({ isActive }) =>
                cn(
                  "group relative flex h-9 items-center rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:focus-visible:ring-white/25",
                  isCompact ? "w-9 justify-center px-0" : "gap-2.5 px-1.5",
                  isActive
                    ? "bg-black/[0.06] text-neutral-950 dark:bg-white/[0.07] dark:text-white"
                    : "text-neutral-600 hover:bg-black/[0.04] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-neutral-100"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-6.5 shrink-0 items-center justify-center rounded-md transition-colors duration-150",
                      isActive
                        ? "bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                        : "bg-black/[0.04] text-neutral-600 group-hover:bg-black/[0.08] group-hover:text-neutral-950 dark:bg-white/[0.05] dark:text-neutral-400 dark:group-hover:bg-white/[0.1] dark:group-hover:text-white"
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  {!isCompact && <span className="truncate">{label}</span>}
                  {isCompact && (
                    <span role="tooltip" className={TOOLTIP_CLASS}>
                      {label}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    );
  }

  return (
    <div
      className={cn(
        "flex h-svh flex-col overflow-hidden bg-[#f4f4f5] text-neutral-950 transition-colors duration-200 dark:bg-black dark:text-white",
        loggingOut && "auth-exit pointer-events-none"
      )}
    >
      {/* Outer top bar */}
      <header
        className="shell-enter relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 px-3 sm:px-4"
        style={{ animationDelay: "0ms" }}
      >
        <div className="flex items-center gap-3.5">
          {/* Mobile drawer toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
            aria-expanded={mobileOpen}
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none lg:hidden dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white dark:focus-visible:ring-white/25"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>

          {/* Desktop: logo acts as sidebar collapse/expand toggle */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="group relative hidden cursor-pointer items-center rounded-lg px-1.5 py-1 transition-colors hover:bg-black/[0.05] focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none lg:inline-flex dark:hover:bg-white/[0.06] dark:focus-visible:ring-white/25"
          >
            <BrainLogo size="sm" />
            <span
              role="tooltip"
              className="pointer-events-none absolute top-full left-0 z-50 mt-2 translate-y-0.5 whitespace-nowrap rounded-md border border-black/[0.1] bg-white px-2.5 py-1.5 text-[11px] leading-none font-medium text-neutral-900 opacity-0 shadow-lg shadow-black/10 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:border-white/[0.12] dark:bg-[#141518] dark:text-neutral-100 dark:shadow-xl dark:shadow-black/75"
            >
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </span>
          </button>

          {/* Mobile: static logo beside menu button */}
          <div className="lg:hidden">
            <BrainLogo size="sm" />
          </div>
        </div>

        {/* Center search bar */}
        <div
          ref={searchContainerRef}
          className="relative hidden max-w-lg flex-1 sm:block"
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            role="combobox"
            aria-label="Search navigation"
            aria-expanded={searchOpen}
            aria-controls="nav-search-results"
            placeholder="Search (/) pages, ecosystem, settings..."
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchOpen(false);
                setQuery("");
                e.currentTarget.blur();
              } else if (e.key === "ArrowDown" && filteredItems.length > 0) {
                e.preventDefault();
                setSearchOpen(true);
                setActiveIndex((i) => (i + 1) % filteredItems.length);
              } else if (e.key === "ArrowUp" && filteredItems.length > 0) {
                e.preventDefault();
                setSearchOpen(true);
                setActiveIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
              } else if (e.key === "Enter" && searchOpen && filteredItems[activeIndex]) {
                e.preventDefault();
                selectSearchItem(filteredItems[activeIndex].to);
              }
            }}
            className="h-9 w-full rounded-lg border border-black/[0.08] bg-white/80 pr-10 pl-9 text-[13px] text-neutral-950 placeholder:text-neutral-500 transition-[border-color,background-color,box-shadow] duration-150 hover:border-black/[0.16] hover:bg-white focus:border-black/[0.24] focus:bg-white focus:ring-2 focus:ring-black/[0.06] focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-white dark:hover:border-white/[0.16] dark:hover:bg-white/[0.07] dark:focus:border-white/[0.26] dark:focus:bg-[#111214] dark:focus:ring-white/[0.08]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-neutral-500 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-black/[0.1] bg-black/[0.03] px-1.5 py-0.5 font-mono text-[10px] leading-none text-neutral-500 md:inline-block dark:border-white/[0.1] dark:bg-white/[0.04]">
              /
            </kbd>
          )}

          {searchOpen && (
            <div
              id="nav-search-results"
              role="listbox"
              className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border border-black/[0.08] bg-white p-1.5 shadow-xl shadow-black/10 dark:border-white/[0.1] dark:bg-[#111214] dark:shadow-2xl dark:shadow-black/70"
            >
              {filteredItems.length > 0 ? (
                filteredItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isHighlighted = idx === activeIndex;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectSearchItem(item.to)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors",
                        isHighlighted
                          ? "bg-black/[0.06] text-neutral-950 dark:bg-white/[0.08] dark:text-white"
                          : "text-neutral-600 hover:bg-black/[0.04] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-md transition-colors",
                          isHighlighted
                            ? "bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                            : "bg-black/[0.04] text-neutral-500 dark:bg-white/[0.05]"
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-600">
                        {item.to}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="px-3 py-2.5 text-[13px] text-neutral-500">
                  No matches for &ldquo;{query}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          {/* Notifications dropdown */}
          <div ref={notificationsRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setAccountOpen(false);
                setNotificationsOpen((v) => !v);
              }}
              aria-label="Notifications — no unread alerts"
              aria-expanded={notificationsOpen}
              aria-haspopup="true"
              className={cn(
                "group relative flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:focus-visible:ring-white/25",
                notificationsOpen
                  ? "border-orange-500/40 bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                  : "border-black/[0.08] bg-white/80 text-neutral-600 hover:border-black/[0.16] hover:bg-white hover:text-neutral-950 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-neutral-400 dark:hover:border-white/[0.2] dark:hover:bg-white/[0.08] dark:hover:text-white"
              )}
            >
              <Bell className="size-4" aria-hidden="true" />
              {!notificationsOpen && (
                <span role="tooltip" className={NAV_TOOLTIP_CLASS}>
                  Notifications
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="shell-panel-enter absolute top-full right-0 z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-xl shadow-black/10 dark:border-white/[0.1] dark:bg-[#111214] dark:shadow-2xl dark:shadow-black/75"
              >
                <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3 dark:border-white/[0.06]">
                  <span className="text-[13px] font-medium text-neutral-950 dark:text-white">
                    Notifications
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.08em] text-neutral-500 uppercase">
                    0 unread
                  </span>
                </div>

                <div className="flex flex-col items-center gap-2.5 px-6 py-9 text-center">
                  <span
                    className="flex size-10 items-center justify-center rounded-xl bg-black/[0.04] text-neutral-500 dark:bg-white/[0.05] dark:text-neutral-400"
                    aria-hidden="true"
                  >
                    <Bell className="size-4.5" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-[13px] font-medium text-neutral-900 dark:text-neutral-200">
                      You&apos;re all caught up
                    </p>
                    <p className="text-[12px] leading-relaxed text-neutral-500">
                      New alerts and activity will appear here.
                    </p>
                  </div>
                </div>

                <div className="border-t border-black/[0.06] p-2 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      navigate("/alerts");
                    }}
                    className="flex h-8 w-full cursor-pointer items-center justify-center rounded-lg text-[12px] font-medium text-neutral-700 transition-colors hover:bg-black/[0.05] hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  >
                    View all alerts
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Light / Dark theme toggle switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
            className="group relative flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-black/[0.12] bg-black/[0.06] p-0.5 transition-colors duration-200 hover:border-black/[0.2] focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:border-white/[0.14] dark:bg-white/[0.08] dark:hover:border-white/[0.26] dark:focus-visible:ring-white/25"
          >
            <Sun
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-1.5 size-3 text-neutral-500 transition-opacity duration-200",
                isDark ? "opacity-55" : "opacity-0"
              )}
            />
            <Moon
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute right-1.5 size-3 text-neutral-500 transition-opacity duration-200",
                isDark ? "opacity-0" : "opacity-55"
              )}
            />
            <span
              className={cn(
                "flex size-5.5 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm shadow-orange-500/30 transition-transform duration-200 ease-out",
                isDark ? "translate-x-5" : "translate-x-0"
              )}
            >
              {isDark ? (
                <Moon className="size-3" aria-hidden="true" />
              ) : (
                <Sun className="size-3" aria-hidden="true" />
              )}
            </span>
            <span role="tooltip" className={NAV_TOOLTIP_CLASS}>
              {isDark ? "Light mode" : "Dark mode"}
            </span>
          </button>

          {user && (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setNotificationsOpen(false);
                  setAccountOpen((v) => !v);
                }}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className={cn(
                  "group relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-black/20 focus-visible:outline-none dark:focus-visible:ring-white/25",
                  accountOpen
                    ? "border-orange-500/50 bg-orange-500 text-white shadow-sm shadow-orange-500/25"
                    : "border-black/[0.12] bg-white text-neutral-800 hover:border-black/[0.25] hover:bg-neutral-50 dark:border-white/[0.14] dark:bg-white/[0.06] dark:text-neutral-100 dark:hover:border-white/[0.28] dark:hover:bg-white/[0.1]"
                )}
              >
                {initial}
                {!accountOpen && (
                  <span role="tooltip" className={NAV_TOOLTIP_CLASS}>
                    Account
                  </span>
                )}
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="shell-panel-enter absolute top-full right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-black/[0.08] bg-white p-1.5 shadow-xl shadow-black/10 dark:border-white/[0.1] dark:bg-[#111214] dark:shadow-2xl dark:shadow-black/75"
                >
                  <div className="flex items-center gap-2.5 border-b border-black/[0.06] px-2.5 py-2.5 dark:border-white/[0.06]">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-semibold text-white shadow-sm shadow-orange-500/25"
                      aria-hidden="true"
                    >
                      {initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-neutral-950 dark:text-white">
                        {displayName}
                      </p>
                      <p className="truncate text-[11px] text-neutral-500">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="py-1">
                    <div className="px-2.5 py-1.5">
                      <span className="inline-flex items-center rounded-full border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 font-mono text-[10px] tracking-[0.08em] text-orange-700 uppercase dark:text-orange-300">
                        {roleLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate("/settings");
                      }}
                      className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-neutral-700 transition-colors hover:bg-black/[0.05] hover:text-neutral-950 focus-visible:bg-black/[0.05] focus-visible:outline-none dark:text-neutral-300 dark:hover:bg-white/[0.06] dark:hover:text-white dark:focus-visible:bg-white/[0.06]"
                    >
                      <Settings className="size-4 text-neutral-500" aria-hidden="true" />
                      Settings
                    </button>
                  </div>

                  <div className="border-t border-black/[0.06] pt-1 dark:border-white/[0.06]">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={loggingOut}
                      onClick={() => {
                        setAccountOpen(false);
                        void handleLogout();
                      }}
                      className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-red-600 transition-colors hover:bg-red-500/10 focus-visible:bg-red-500/10 focus-visible:outline-none disabled:opacity-60 dark:text-red-400"
                    >
                      {loggingOut ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <LogOut className="size-4" aria-hidden="true" />
                      )}
                      {loggingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] dark:bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-black/[0.08] bg-[#f4f4f5] px-3 py-4 dark:border-white/[0.08] dark:bg-black">
            <div className="mb-5 flex items-center justify-between px-1">
              <BrainLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-black/[0.06] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(false, () => setMobileOpen(false))}
            </div>

            {user && (
              <div className="mt-4 border-t border-black/[0.08] px-2 pt-3 dark:border-white/[0.08]">
                <p className="truncate font-mono text-[10px] tracking-[0.14em] text-neutral-500 uppercase dark:text-neutral-600">
                  {roleLabel}
                </p>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Body row: sidebar + inset rounded-corner workspace box */}
      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar (clicking blank space when collapsed expands it) */}
        <aside
          onClick={(e) => {
            if (!collapsed) return;
            const target = e.target as HTMLElement | null;
            if (target?.closest("a, button, [role='status']")) return;
            setCollapsed(false);
          }}
          className={cn(
            "shell-enter relative z-20 hidden shrink-0 flex-col pb-3.5 transition-[width] duration-200 ease-out lg:flex",
            collapsed ? "w-14 cursor-pointer items-center px-2.5" : "w-56 px-3"
          )}
          style={{ animationDelay: "60ms" }}
        >
          <div
            className={cn(
              "flex-1 pt-1",
              collapsed ? "overflow-visible" : "overflow-y-auto"
            )}
          >
            {renderNavLinks(collapsed)}
          </div>

          <div
            className={cn(
              "border-t border-black/[0.08] pt-3 dark:border-white/[0.08]",
              collapsed ? "flex w-full justify-center" : "px-3"
            )}
          >
            {collapsed ? (
              <div
                tabIndex={0}
                role="status"
                aria-label={roleLabel ? `Signed in as ${roleLabel}` : "Online"}
                className="group relative flex size-7 cursor-default items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/25"
              >
                <span className="size-1.5 rounded-full bg-orange-500/85" aria-hidden="true" />
                <span
                  role="tooltip"
                  className={cn(TOOLTIP_CLASS, "font-mono text-[11px] tracking-[0.06em] uppercase")}
                >
                  {roleLabel || "Online"}
                </span>
              </div>
            ) : (
              <p className="truncate font-mono text-[10px] tracking-[0.14em] text-neutral-500 uppercase dark:text-neutral-600">
                {roleLabel}
              </p>
            )}
          </div>
        </aside>

        {/* Inset rounded-corner rectangle box */}
        <div className="flex min-w-0 flex-1 px-2.5 pb-2.5 sm:px-3.5 sm:pb-3.5 lg:pl-0">
          <main
            className="shell-panel-enter relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-sm shadow-black/[0.03] transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#0e0f11] dark:shadow-none"
            style={{ animationDelay: "90ms" }}
          >
            <div
              className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.08)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(249,115,22,0.06)_0%,transparent_70%)]"
              aria-hidden="true"
            />
            <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-10 sm:px-10 sm:py-12">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
