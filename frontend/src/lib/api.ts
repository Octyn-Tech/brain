import type { Project, ProjectCreate, User } from "@/lib/types";

/**
 * Single source of truth for all API configuration, endpoint paths,
 * auth storage keys, and HTTP request handlers.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

export const API_STORAGE_KEYS = {
  accessToken: "cm_token",
  refreshToken: "cm_refresh",
} as const;

export const API_CONFIG = {
  baseUrl: API_BASE_URL,
  loginRedirectPath: `${import.meta.env.BASE_URL}login`,
  refreshBufferMs: 2 * 60 * 1000,
  minRefreshDelayMs: 1000,
} as const;

export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    refresh: "/auth/refresh",
    me: "/auth/me",
    logout: "/auth/logout",
  },
  projects: {
    list: "/projects",
    create: "/projects",
    delete: (id: string) => `/projects/${encodeURIComponent(id)}`,
  },
} as const;

const NO_REDIRECT_PATHS: readonly string[] = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.refresh,
];

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_CONFIG.baseUrl}${normalizedPath}`;
}

export function getToken(): string | null {
  return localStorage.getItem(API_STORAGE_KEYS.accessToken);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(API_STORAGE_KEYS.refreshToken);
}

export function setTokens(
  accessToken: string | null,
  refreshToken?: string | null
) {
  if (accessToken) {
    localStorage.setItem(API_STORAGE_KEYS.accessToken, accessToken);
  } else if (accessToken === null) {
    localStorage.removeItem(API_STORAGE_KEYS.accessToken);
  }

  if (refreshToken) {
    localStorage.setItem(API_STORAGE_KEYS.refreshToken, refreshToken);
  } else if (refreshToken === null) {
    localStorage.removeItem(API_STORAGE_KEYS.refreshToken);
  }
}

export function setToken(token: string | null) {
  setTokens(token, undefined);
}

export function clearTokens() {
  setTokens(null, null);
}

let refreshPromise: Promise<boolean> | null = null;

export async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  const refresh = getRefreshToken();
  if (!refresh) return false;

  refreshPromise = (async () => {
    try {
      const response = await fetch(buildUrl(API_ENDPOINTS.auth.refresh), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!response.ok) return false;
      const result = (await response.json()) as {
        access_token: string;
        refresh_token: string;
      };
      setTokens(result.access_token, result.refresh_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseErrorDetail(res: Response): Promise<string> {
  let detail = res.statusText;
  try {
    const body = await res.json();
    detail =
      typeof body.detail === "string"
        ? body.detail
        : JSON.stringify(body.detail);
  } catch {
    /* keep statusText */
  }
  return `${detail} (${res.status})`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(buildUrl(path), { ...options, headers });

  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const nextToken = getToken();
      if (nextToken) {
        headers.Authorization = `Bearer ${nextToken}`;
      } else {
        delete headers.Authorization;
      }
      res = await fetch(buildUrl(path), { ...options, headers });
    }

    if (res.status === 401) {
      clearTokens();
      const shouldSkipRedirect = NO_REDIRECT_PATHS.some((p) =>
        path.startsWith(p)
      );
      if (!shouldSkipRedirect) {
        window.location.href = API_CONFIG.loginRedirectPath;
      }
      throw new Error("Unauthorized");
    }
  }

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/* ==================== Auth API ==================== */

export async function login(email: string, password: string): Promise<void> {
  const data = await apiFetch<{ access_token: string; refresh_token: string }>(
    API_ENDPOINTS.auth.login,
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }
  );
  setTokens(data.access_token, data.refresh_token);
}

export async function fetchCurrentUser(): Promise<User> {
  return apiFetch<User>(API_ENDPOINTS.auth.me);
}

export async function logoutRequest(): Promise<void> {
  await apiFetch<void>(API_ENDPOINTS.auth.logout, { method: "POST" });
}

/* ==================== Projects API ==================== */

export const PROJECTS_CHANGED_EVENT = "brain:projects-changed";

function notifyProjectsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PROJECTS_CHANGED_EVENT));
  }
}

export async function listProjects(): Promise<Project[]> {
  return apiFetch<Project[]>(API_ENDPOINTS.projects.list);
}

export async function createProject(payload: ProjectCreate): Promise<Project> {
  const created = await apiFetch<Project>(API_ENDPOINTS.projects.create, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  notifyProjectsChanged();
  return created;
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch<void>(API_ENDPOINTS.projects.delete(id), {
    method: "DELETE",
  });
  notifyProjectsChanged();
}
