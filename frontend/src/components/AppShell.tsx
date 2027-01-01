import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ScrollText,
  Search,
  Server,
  Settings,
  X,
} from "lucide-react";
import { BrainLogo } from "@/components/BrainLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/servers", label: "Servers", icon: Server },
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

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, logout, loggingOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isHoverExpanded = collapsed && hoverExpanded;
  const isSidebarCompact = collapsed && !hoverExpanded;
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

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

  function renderNavLinks(isCompact: boolean, onSelect?: () => void) {
    return (
      <nav aria-label="Primary" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={isCompact ? label : undefined}
            onClick={onSelect}
            className={({ isActive }) =>
              cn(
                "group relative flex h-9 items-center rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:outline-none",
                isCompact ? "w-9 justify-center px-0" : "gap-3 px-3",
                isActive
                  ? "bg-white/[0.08] text-white"
                  : "text-neutral-400 hover:bg-white/[0.05] hover:text-neutral-100"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && !isCompact && (
                  <span
                    className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-orange-400"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    isActive
                      ? "text-orange-400"
                      : "text-neutral-500 group-hover:text-neutral-200"
                  )}
                />
                {!isCompact && <span className="truncate">{label}</span>}
                {isCompact && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 flex -translate-x-1 -translate-y-1/2 items-center whitespace-nowrap rounded-md border border-white/[0.12] bg-[#141518] px-2.5 py-1.5 text-[12px] leading-none font-medium text-neutral-100 opacity-0 shadow-xl shadow-black/75 transition-all duration-150 before:absolute before:top-1/2 before:-left-[5px] before:size-2 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-white/[0.12] before:bg-[#141518] before:content-[''] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  >
                    {label}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <div
      className={cn(
        "flex h-svh flex-col overflow-hidden bg-black text-white",
        loggingOut && "auth-exit pointer-events-none"
      )}
    >
      {/* Outer top bar */}
      <header
        className="shell-enter relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 px-3 sm:px-4"
        style={{ animationDelay: "0ms" }}
      >
        <div className="flex items-center gap-2.5">
          {/* Mobile drawer toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
            aria-expanded={mobileOpen}
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:outline-none lg:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>

          {/* Desktop: logo acts as sidebar collapse/expand toggle */}
          <button
            type="button"
            onClick={() => {
              setHoverExpanded(false);
              setCollapsed((v) => !v);
            }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="group relative hidden cursor-pointer items-center rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:outline-none lg:inline-flex"
          >
            <BrainLogo size="sm" />
            <span
              role="tooltip"
              className="pointer-events-none absolute top-full left-0 z-50 mt-2 translate-y-0.5 whitespace-nowrap rounded-md border border-white/[0.12] bg-[#141518] px-2.5 py-1.5 text-[11px] leading-none font-medium text-neutral-100 opacity-0 shadow-xl shadow-black/75 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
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
            placeholder="Search (/) pages, servers, settings..."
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
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-white/[0.05] pr-10 pl-9 text-[13px] text-white placeholder:text-neutral-500 transition-[border-color,background-color,box-shadow] duration-150 hover:border-white/[0.16] hover:bg-white/[0.07] focus:border-white/[0.26] focus:bg-[#111214] focus:ring-2 focus:ring-white/[0.08] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-neutral-500 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] leading-none text-neutral-500 md:inline-block">
              /
            </kbd>
          )}

          {searchOpen && (
            <div
              id="nav-search-results"
              role="listbox"
              className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border border-white/[0.1] bg-[#111214] p-1.5 shadow-2xl shadow-black/70"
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
                          ? "bg-white/[0.08] text-white"
                          : "text-neutral-400 hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          isHighlighted ? "text-orange-400" : "text-neutral-500"
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="font-mono text-[11px] text-neutral-600">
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

        <div className="flex items-center gap-2.5">
          {user && (
            <div className="flex items-center gap-2.5">
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-xs font-medium text-neutral-200"
                aria-hidden="true"
              >
                {initial}
              </span>
              <span className="hidden max-w-[200px] truncate text-[13px] text-neutral-400 sm:inline">
                {user.email}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-white/[0.08] bg-black px-3 py-4">
            <div className="mb-5 flex items-center justify-between px-1">
              <BrainLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(false, () => setMobileOpen(false))}
            </div>

            {user && (
              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-2.5 px-2 pb-3">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-xs font-medium text-neutral-200"
                    aria-hidden="true"
                  >
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-neutral-200">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-neutral-500">
                      {user.role.replace("_", " ")}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={loggingOut}
                  onClick={() => void handleLogout()}
                  className="h-9 w-full cursor-pointer justify-start gap-2.5 rounded-lg px-3 text-[13px] text-neutral-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-60"
                >
                  {loggingOut ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}
                  {loggingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Body row: sidebar + inset rounded-corner workspace box */}
      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar (reserves w-14 when pinned collapsed; floats open on hover) */}
        <aside
          className={cn(
            "shell-enter relative z-20 hidden shrink-0 transition-[width] duration-200 ease-out lg:block",
            collapsed ? "w-14" : "w-56"
          )}
          style={{ animationDelay: "60ms" }}
        >
          <div
            onMouseEnter={() => {
              if (collapsed) setHoverExpanded(true);
            }}
            onMouseLeave={() => setHoverExpanded(false)}
            className={cn(
              "flex h-full flex-col pb-3.5 transition-[width,background-color,border-color,box-shadow] duration-200 ease-out",
              isHoverExpanded
                ? "absolute inset-y-0 left-0 w-56 border-r border-white/[0.08] bg-black/95 px-3 shadow-2xl shadow-black/75 backdrop-blur-md"
                : isSidebarCompact
                  ? "w-14 items-center px-2.5"
                  : "w-56 px-3"
            )}
          >
            <div
              className={cn(
                "flex-1 pt-1",
                isSidebarCompact ? "overflow-visible" : "overflow-y-auto"
              )}
            >
              {renderNavLinks(isSidebarCompact)}
            </div>

            <div
              className={cn(
                "border-t border-white/[0.08] pt-3",
                isSidebarCompact ? "flex flex-col items-center gap-2" : "space-y-2"
              )}
            >
              {isSidebarCompact ? (
                <>
                  <div
                    tabIndex={0}
                    role="status"
                    aria-label={roleLabel ? `Signed in as ${roleLabel}` : "Online"}
                    className="group relative flex size-7 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white/25"
                  >
                    <span className="size-1.5 rounded-full bg-orange-500/85" aria-hidden="true" />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 flex -translate-x-1 -translate-y-1/2 items-center whitespace-nowrap rounded-md border border-white/[0.12] bg-[#141518] px-2.5 py-1.5 font-mono text-[11px] leading-none tracking-[0.06em] text-neutral-100 uppercase opacity-0 shadow-xl shadow-black/75 transition-all duration-150 before:absolute before:top-1/2 before:-left-[5px] before:size-2 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-white/[0.12] before:bg-[#141518] before:content-[''] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                    >
                      {roleLabel || "Online"}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                    aria-label={loggingOut ? "Signing out" : "Sign out"}
                    className="group relative flex size-9 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:outline-none disabled:opacity-60"
                  >
                    {loggingOut ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="size-4" aria-hidden="true" />
                    )}
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 flex -translate-x-1 -translate-y-1/2 items-center whitespace-nowrap rounded-md border border-white/[0.12] bg-[#141518] px-2.5 py-1.5 text-[12px] leading-none font-medium text-neutral-100 opacity-0 shadow-xl shadow-black/75 transition-all duration-150 before:absolute before:top-1/2 before:-left-[5px] before:size-2 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-white/[0.12] before:bg-[#141518] before:content-[''] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                    >
                      {loggingOut ? "Signing out…" : "Sign out"}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <p className="truncate px-3 font-mono text-[10px] tracking-[0.14em] text-neutral-600 uppercase">
                    {roleLabel}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                    className="h-9 w-full cursor-pointer justify-start gap-3 rounded-lg px-3 text-[13px] font-medium text-neutral-400 hover:bg-white/[0.05] hover:text-white disabled:opacity-60"
                  >
                    {loggingOut ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="size-4" aria-hidden="true" />
                    )}
                    {loggingOut ? "Signing out…" : "Sign out"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </aside>

        {/* Inset rounded-corner rectangle box */}
        <div className="flex min-w-0 flex-1 px-2.5 pb-2.5 sm:px-3.5 sm:pb-3.5 lg:pl-0">
          <main
            className="shell-panel-enter relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0f11]"
            style={{ animationDelay: "90ms" }}
          >
            <div
              className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.06)_0%,transparent_70%)] blur-3xl"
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
