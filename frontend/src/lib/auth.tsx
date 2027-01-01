import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    API_CONFIG,
    clearTokens,
    fetchCurrentUser,
    getToken,
    logoutRequest,
    refreshAccessToken,
} from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthState {
    user: User | null;
    loading: boolean;
    loggingOut: boolean;
    isAdmin: boolean;
    isSuperAdmin: boolean;
    reload: () => Promise<void>;
    logout: () => Promise<void>;
}

const LOGOUT_ANIMATION_MS = 280;
const LOGOUT_REQUEST_TIMEOUT_MS = 600;

const AuthContext = createContext<AuthState | null>(null);

function getTokenExpiry(): number | null {
    try {
        const token = getToken();
        if (!token) return null;
        const segment = token.split(".")[1];
        if (!segment) return null;
        // Convert JWT base64url segment to standard base64 before decoding
        const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const payload = JSON.parse(atob(padded)) as { exp?: unknown };
        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(!!getToken());
    const [loggingOut, setLoggingOut] = useState(false);
    const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const performRefresh = useCallback(async () => {
        const success = await refreshAccessToken();
        if (!success) {
            clearTokens();
            setUser(null);
            return;
        }
        const exp = getTokenExpiry();
        if (exp) {
            const ttl = exp - Date.now();
            if (ttl > 0) {
                refreshTimerRef.current = setTimeout(() => {
                    void performRefresh();
                }, Math.max(ttl - API_CONFIG.refreshBufferMs, API_CONFIG.minRefreshDelayMs));
            }
        }
    }, []);

    const scheduleRefresh = useCallback(() => {
        if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
        const exp = getTokenExpiry();
        if (!exp) return;
        const ttl = exp - Date.now();
        if (ttl <= 0) return;
        refreshTimerRef.current = setTimeout(() => {
            void performRefresh();
        }, Math.max(ttl - API_CONFIG.refreshBufferMs, API_CONFIG.minRefreshDelayMs));
    }, [performRefresh]);

    const reload = useCallback(async () => {
        if (!getToken()) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const me = await fetchCurrentUser();
            setUser(me);
            scheduleRefresh();
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, [scheduleRefresh]);

    useEffect(() => {
        void reload();
        return () => {
            if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
        };
    }, [reload]);

    const logout = useCallback(async () => {
        if (loggingOut) return;
        setLoggingOut(true);

        const requestPromise = logoutRequest().catch(() => {
            // Ignore network errors during logout
        });
        const animationWait = new Promise<void>((resolve) => {
            setTimeout(resolve, LOGOUT_ANIMATION_MS);
        });
        const requestCap = new Promise<void>((resolve) => {
            setTimeout(resolve, LOGOUT_REQUEST_TIMEOUT_MS);
        });

        try {
            await Promise.all([animationWait, Promise.race([requestPromise, requestCap])]);
        } finally {
            if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
            clearTokens();
            setUser(null);
            setLoggingOut(false);
        }
    }, [loggingOut]);

    const roleStr = user?.role ? String(user.role).toLowerCase() : "";
    const isSuperAdmin = roleStr === "super_admin";
    const isAdmin = isSuperAdmin || roleStr === "admin";

    useEffect(() => {
        const root = document.documentElement;
        const body = document.body;
        root.classList.remove("tui-theme");
        root.classList.add("dark");
        body.classList.remove("tui-theme");
        body.classList.add("dark");
    }, []);

    const value = useMemo<AuthState>(
        () => ({
            user,
            loading,
            loggingOut,
            isAdmin,
            isSuperAdmin,
            reload,
            logout,
        }),
        [user, loading, loggingOut, isAdmin, isSuperAdmin, reload, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be within AuthProvider");
    }
    return ctx;
}