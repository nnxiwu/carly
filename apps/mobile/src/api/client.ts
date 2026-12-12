import { getAccessToken } from "./access-token";
import { notifySessionExpired, refreshSession } from "./refresh-session";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

type Options = {
  method?: string;
  body?: unknown;
};

export async function apiFetch<T>(
  path: string,
  options: Options = {},
  isRetry = false,
): Promise<T> {
  const { method, body } = options;
  const accessToken = getAccessToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let response: Response;

  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.warn("fetch failed", API_URL, error);
    throw new ApiError(0, "network_error", "Could not reach the server");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let result;

  try {
    result = await response.json();
  } catch (error) {
    throw new ApiError(
      response.status,
      "invalid_response",
      "Unexpected response from the server",
    );
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      result.error.code === "unauthorized" &&
      !isRetry
    ) {
      const newToken = await refreshSession();
      if (newToken) {
        return apiFetch<T>(path, options, true);
      }
      notifySessionExpired();
    }
    throw new ApiError(
      response.status,
      result.error.code,
      result.error.message,
    );
  }
  return result;
}
