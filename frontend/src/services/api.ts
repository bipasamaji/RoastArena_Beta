/// <reference types="vite/client" />
// API service layer

import { clearStoredAccessToken, getStoredAccessToken } from "../store";

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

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
    credentials: "include",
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

// add near existing auth helpers

export function getGoogleOAuthUrl() {
  const redirectUri = `${window.location.origin}/?auth_provider=google`;
  const encodedRedirect = encodeURIComponent(redirectUri);
  return `${API_BASE_URL}/auth/oauth/google/start?redirect_uri=${encodedRedirect}`;
}
