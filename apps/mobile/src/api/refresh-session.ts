import { apiFetch, ApiError } from "./client";
import { setAccessToken } from "./access-token";
import {
  getRefreshToken,
  saveRefreshToken,
  clearRefreshToken,
} from "./refresh-token-storage";

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
};

// Shared so concurrent callers don't each rotate the same refresh token.
let inFlight: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const result = await apiFetch<TokenResponse>("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });
    setAccessToken(result.accessToken);
    await saveRefreshToken(result.refreshToken);
    return result.accessToken;
  } catch (error) {
    if (error instanceof ApiError && error.code === "invalid_refresh_token") {
      await clearRefreshToken();
      return null;
    }
    throw error;
  }
}

// Returns the new access token, or null if there's no session.
// Throws on other errors, such as a network failure.
export function refreshSession(): Promise<string | null> {
  if (inFlight) {
    return inFlight;
  }
  inFlight = doRefresh().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

let onSessionExpired: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

export function notifySessionExpired(): void {
  onSessionExpired?.();
}
