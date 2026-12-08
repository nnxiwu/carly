import { createContext, useContext, useState, type ReactNode } from "react";
import { apiFetch } from "@/api/client";
import { setAccessToken } from "@/api/access-token";
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from "@/api/refresh-token-storage";

export type AuthStatus = "loading" | "signedOut" | "signedIn";

type AuthContextValue = {
  status: AuthStatus;
  signIn: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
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
    setStatus("signedOut");
  }

  return (
    <AuthContext.Provider value={{ status, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
