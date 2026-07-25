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

import {
  configureApiBaseUrl,
  defaultApiBaseUrl,
  normalizeApiBaseUrl,
} from "@/lib/api";

const SERVER_URL_KEY = "dcaa-pos-api-base-url";

interface ServerContextValue {
  apiBaseUrl: string;
  defaultApiBaseUrl: string;
  isRestoring: boolean;
  saveApiBaseUrl: (value: string) => Promise<string>;
  restoreDefaultApiBaseUrl: () => Promise<void>;
}

const ServerContext = createContext<ServerContextValue | null>(null);

export function ServerProvider({ children }: PropsWithChildren) {
  const [apiBaseUrl, setApiBaseUrl] = useState(defaultApiBaseUrl);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(SERVER_URL_KEY)
      .then(async (stored) => {
        if (!active || !stored) {
          return;
        }
        try {
          const normalized = configureApiBaseUrl(stored);
          setApiBaseUrl(normalized);
        } catch {
          await SecureStore.deleteItemAsync(SERVER_URL_KEY);
        }
      })
      .catch(() => {
        configureApiBaseUrl(defaultApiBaseUrl);
        if (active) {
          setApiBaseUrl(defaultApiBaseUrl);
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

  const saveApiBaseUrl = useCallback(async (value: string) => {
    const normalized = normalizeApiBaseUrl(value);
    await SecureStore.setItemAsync(SERVER_URL_KEY, normalized);
    configureApiBaseUrl(normalized);
    setApiBaseUrl(normalized);
    return normalized;
  }, []);

  const restoreDefaultApiBaseUrl = useCallback(async () => {
    await SecureStore.deleteItemAsync(SERVER_URL_KEY);
    configureApiBaseUrl(defaultApiBaseUrl);
    setApiBaseUrl(defaultApiBaseUrl);
  }, []);

  const value = useMemo(
    () => ({
      apiBaseUrl,
      defaultApiBaseUrl,
      isRestoring,
      saveApiBaseUrl,
      restoreDefaultApiBaseUrl,
    }),
    [
      apiBaseUrl,
      isRestoring,
      restoreDefaultApiBaseUrl,
      saveApiBaseUrl,
    ],
  );

  return (
    <ServerContext.Provider value={value}>{children}</ServerContext.Provider>
  );
}

export function useServerConnection(): ServerContextValue {
  const value = useContext(ServerContext);
  if (!value) {
    throw new Error("useServerConnection must be used inside ServerProvider.");
  }
  return value;
}
