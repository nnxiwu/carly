import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/api/client";
import { setAccessToken } from "@/api/access-token";
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from "@/api/refresh-token-storage";
import { refreshSession, setOnSessionExpired } from "@/api/refresh-session";
import { useQueryClient } from "@tanstack/react-query";

export type AuthStatus = "loading" | "signedOut" | "signedIn" | "unreachable";

type AuthContextValue = {
  status: AuthStatus;
  signIn: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => Promise<void>;
};

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");

  async function signIn(email: string, password: string): Promise<void> {
    const options = {
      method: "POST",
      body: {
        email,
        password,
      },
    };
    const result = await apiFetch<TokenResponse>("/auth/login", options);
    setAccessToken(result.accessToken);
    await saveRefreshToken(result.refreshToken);
    setStatus("signedIn");
  }

  async function register(email: string, password: string): Promise<void> {
    const options = {
      method: "POST",
      body: {
        email,
        password,
      },
    };
    const result = await apiFetch<TokenResponse>("/auth/register", options);
    setAccessToken(result.accessToken);
    await saveRefreshToken(result.refreshToken);
    setStatus("signedIn");
  }

  async function signOut(): Promise<void> {
    const refreshToken = await getRefreshToken();
    const options = {
      method: "POST",
      body: {
        refreshToken,
      },
    };
    if (refreshToken) {
      try {
        await apiFetch<void>("/auth/logout", options);
      } catch (e) {
        console.warn("it failed", e);
      }
    }
    setAccessToken(null);
    await clearRefreshToken();
    queryClient.clear();
    setStatus("signedOut");
  }

  const restoreStarted = useRef(false);

  async function restoreSession(): Promise<void> {
    setStatus("loading");

    try {
      const result = await refreshSession();
      if (!result) {
        setStatus("signedOut");
      } else {
        setStatus("signedIn");
      }
    } catch (error) {
      console.warn("refresh failed", error);
      setStatus("unreachable");
    }
  }

  useEffect(() => {
    if (restoreStarted.current) return;
    restoreStarted.current = true;
    restoreSession();
  }, []);

  useEffect(() => {
    setOnSessionExpired(() => {
      queryClient.clear();
      setStatus("signedOut");
    });
    return () => setOnSessionExpired(null);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{ status, signIn, register, signOut, retry: restoreSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
