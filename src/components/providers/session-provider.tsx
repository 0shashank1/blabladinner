"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { AuthSession } from "@/lib/auth/session";
import { getSession, subscribeSession } from "@/lib/auth/store";
import { refreshSession } from "@/lib/auth/client";

type SessionContextValue = {
  session: AuthSession | null;
  loading: boolean;
  mode: "guest" | "host";
  setMode: (mode: "guest" | "host") => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, getSession, () => null);
  const [loading, setLoading] = useState(true);
  const [mode, setModeState] = useState<"guest" | "host">("guest");

  useEffect(() => {
    const stored = window.localStorage.getItem("bbd_mode");
    if (stored === "host" || stored === "guest") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate client-only preference after mount to avoid SSR mismatch
      setModeState(stored);
    }
    const hasRefresh = document.cookie.includes("bbd_refresh_exp=");
    if (!hasRefresh) {
      setLoading(false);
      return;
    }
    void refreshSession().finally(() => setLoading(false));
  }, []);

  const setMode = (next: "guest" | "host") => {
    setModeState(next);
    window.localStorage.setItem("bbd_mode", next);
  };

  return <SessionContext.Provider value={{ session, loading, mode, setMode }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
