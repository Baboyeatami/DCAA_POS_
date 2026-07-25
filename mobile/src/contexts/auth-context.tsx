import * as SecureStore from "expo-secure-store";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { login as loginRequest, logout as logoutRequest } from "@/lib/api";
import type { Session } from "@/types/api";

const SESSION_KEY = "dcaa-pos-session";

interface AuthContextValue {
  session: Session | null;
  isRestoring: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearExpiredSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(SESSION_KEY)
      .then((stored) => {
        if (active && stored) {
          setSession(JSON.parse(stored) as Session);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsRestoring(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const nextSession = await loginRequest(username, password);
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const clearExpiredSession = useCallback(async () => {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    setSession(null);
  }, []);

  const signOut = useCallback(async () => {
    const token = session?.token;
    if (token) {
      await logoutRequest(token).catch(() => undefined);
    }
    await clearExpiredSession();
  }, [clearExpiredSession, session?.token]);

  const value = useMemo(
    () => ({
      session,
      isRestoring,
      signIn,
      signOut,
      clearExpiredSession,
    }),
    [clearExpiredSession, isRestoring, session, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return value;
}
