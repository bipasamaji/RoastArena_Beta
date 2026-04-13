// Global state primitives + auth session helpers

export const ACCESS_TOKEN_KEY = "accessToken";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getStoredAccessToken(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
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
  return {
    user: {
      username: null,
      email: null,
      isAuthenticated: Boolean(getStoredAccessToken()),
    },
    battle: {
      activeBattleId: null,
    },
  };
}

export const initialState: RootState = getInitialState();
