/// <reference types="vite/client" />
// API service layer

import {
  clearStoredAccessToken,
  getStoredAccessToken,
  isAccessTokenExpired,
  persistAccessToken,
} from "../store";

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
export const WS_BASE_URL  = import.meta.env.VITE_WS_URL  ?? "ws://localhost:8081";

type ApiErrorPayload = {
  message?: string;
};

async function getErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiErrorPayload;
    if (data?.message) return data.message;
  } catch {
    // ignore json parse errors and fallback below
  }
  return `API error: ${res.status}`;
}

async function refreshAccessTokenRaw(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

export async function ensureAccessToken(allowRefresh = true): Promise<string | null> {
  const stored = getStoredAccessToken();
  if (stored && !isAccessTokenExpired(stored)) {
    return stored;
  }
  if (!allowRefresh) {
    return stored ?? null;
  }
  const refreshed = await refreshAccessTokenRaw();
  if (refreshed) {
    persistAccessToken(refreshed);
    return refreshed;
  }
  clearStoredAccessToken();
  return null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const token = await ensureAccessToken(allowRefresh);
  const headers = new Headers(options.headers ?? {});

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    // Do NOT set credentials:'include' globally — it forbids CORS wildcard.
    // Cookie-based endpoints (refresh, logout) pass credentials in their own options.
  });

  if (!res.ok) {
    if (res.status === 401 && allowRefresh) {
      const refreshed = await refreshAccessTokenRaw();
      if (refreshed) {
        persistAccessToken(refreshed);
        return apiFetch<T>(path, options, false);
      }
      clearStoredAccessToken();
    }
    throw new Error(await getErrorMessage(res));
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

// `next` is where the app should land once the OAuth round trip completes
// (e.g. "/matchmaking") — the backend echoes any extra query params on
// `redirect_uri` back unchanged, so HomePage can pick it up and navigate
// straight there instead of stranding the user on "/".
export function getGoogleOAuthUrl(next?: string) {
  const redirect = new URL("/", window.location.origin);
  redirect.searchParams.set("auth_provider", "google");
  if (next) redirect.searchParams.set("next", next);
  const encodedRedirect = encodeURIComponent(redirect.toString());
  return `${API_BASE_URL}/auth/oauth/google/start?redirect_uri=${encodedRedirect}`;
}

// These two endpoints need the refresh_token HttpOnly cookie, so credentials:include is required.
export function refreshAccessToken() {
  return apiFetch<{ access_token: string }>("/auth/refresh", {
    method: "POST",
    credentials: "include",
  }, false);
}

export function logout() {
  return apiFetch<void>("/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}


// ─── User / Dashboard ─────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  alias: string;
  elo: number;
  wins: number;
  losses: number;
  total_battles: number;
  win_streak: number;
  title: string;
  verified: boolean;
  created_at: string;
  last_active: string | null;
}

export function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/api/me");
}

export function updateAlias(alias: string): Promise<{ id: string; alias: string }> {
  return apiFetch<{ id: string; alias: string }>("/api/me", {
    method: "PATCH",
    body: JSON.stringify({ alias }),
  });
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  rank: number;
  id: string;
  alias: string;
  elo: number;
  wins: number;
  losses: number;
  total_battles: number;
  win_streak: number;
  title: string;
}

export function getLeaderboard(limit = 50): Promise<{ leaderboard: LeaderboardEntry[] }> {
  return apiFetch<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?limit=${limit}`);
}

// ─── Live Battles ─────────────────────────────────────────────────────────────

export interface LiveBattle {
  battle_id: string;
  fighter1: string;
  fighter2: string;
  fighter1_alias?: string;
  fighter2_alias?: string;
  started_at: string;
  spectators: number;
}

export function getLiveBattles(): Promise<{ battles: LiveBattle[]; total: number }> {
  return apiFetch<{ battles: LiveBattle[]; total: number }>("/api/battles/live");
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface ArenaStats {
  online_users: number;
  live_battles: number;
  total_spectators: number;
}

export function getArenaStats(): Promise<ArenaStats> {
  return apiFetch<ArenaStats>("/api/stats");
}
