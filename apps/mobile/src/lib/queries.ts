import type { MobileConfig } from "@civic/core";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api";

export const mobileConfigQueryKey = ["mobile-config"] as const;

export function useMobileConfig() {
  return useQuery({
    queryKey: mobileConfigQueryKey,
    queryFn: () => apiFetch<MobileConfig>("/api/mobile/config"),
    staleTime: 60_000,
  });
}
