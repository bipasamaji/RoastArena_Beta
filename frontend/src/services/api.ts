/// <reference types="vite/client" />
// API service layer

import { clearStoredAccessToken, getStoredAccessToken } from "../store";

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

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredAccessToken();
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
    if (res.status === 401) {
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

export function requestEmailOtp(email: string) {
  return apiFetch<{ status: string }>("/auth/email/request-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function verifyEmailOtp(email: string, otp: string) {
  return apiFetch<{ access_token: string }>("/auth/email/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
}

export function getGoogleOAuthUrl() {
  const redirectUri = `${window.location.origin}/?auth_provider=google`;
  const encodedRedirect = encodeURIComponent(redirectUri);
  return `${API_BASE_URL}/auth/oauth/google/start?redirect_uri=${encodedRedirect}`;
}

// These two endpoints need the refresh_token HttpOnly cookie, so credentials:include is required.
export function refreshAccessToken() {
  return apiFetch<{ access_token: string }>("/auth/refresh", {
    method: "POST",
    credentials: "include",
  });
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
