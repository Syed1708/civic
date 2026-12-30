import { useEffect, useState } from "react";

import { getAuthCookieHeader } from "@/lib/auth-client";

export function useMediaHeaders(): Record<string, string> | undefined {
  const [headers, setHeaders] = useState<Record<string, string> | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void getAuthCookieHeader()
      .then((cookie) => {
        if (active && cookie) setHeaders({ Cookie: cookie });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return headers;
}
