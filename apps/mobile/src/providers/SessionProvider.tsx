import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { configureApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";

type SessionHook = ReturnType<typeof authClient.useSession>;
type SessionData = SessionHook["data"];

export interface SessionValue {
  session: SessionData;
  user: NonNullable<SessionData>["user"] | null;
  isPending: boolean;
  refetch: SessionHook["refetch"];
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!isPending && !hydrated) setHydrated(true);
  }, [isPending, hydrated]);

  useEffect(() => {
    configureApi({
      onUnauthorized: () => {
        queryClient.clear();
        void authClient.signOut().catch(() => undefined);
      },
    });
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      session: data ?? null,
      user: data?.user ?? null,
      isPending: isPending && !hydrated,
      refetch,
    }),
    [data, isPending, refetch, hydrated],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
