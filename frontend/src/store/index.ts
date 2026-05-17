// Global state primitives + auth session helpers

export const ACCESS_TOKEN_KEY = "accessToken";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getStoredAccessToken(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

type JwtPayload = {
  exp?: number;
};

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  const withPadding = padded + "=".repeat(padLength);
  return atob(withPadding);
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const json = decodeBase64Url(parts[1]);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(token: string, skewSeconds = 30): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= nowSeconds + skewSeconds;
}

export function persistAccessToken(token: string) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearStoredAccessToken() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export type RootState = {
  user: {
    username: string | null;
    email: string | null;
    isAuthenticated: boolean;
  };
  battle: {
    activeBattleId: string | null;
  };
};

export function getInitialState(): RootState {
  const token = getStoredAccessToken();
  const hasValidToken = Boolean(token) && !isAccessTokenExpired(token!);
  return {
    user: {
      username: null,
      email: null,
      isAuthenticated: hasValidToken,
    },
    battle: {
      activeBattleId: null,
    },
  };
}

export const initialState: RootState = getInitialState();
