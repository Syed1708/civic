import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

import { configureApi, getApiUrl } from "@/lib/api";

export const authClient = createAuthClient({
  baseURL: getApiUrl(),
  plugins: [
    expoClient({
      scheme: "civic",
      storagePrefix: "civic",
      storage: SecureStore,
    }),
  ],
});

type CookieClient = typeof authClient & { getCookie?: () => Promise<string> };

export async function getAuthCookieHeader(): Promise<string> {
  try {
    const client = authClient as CookieClient;
    if (typeof client.getCookie !== "function") return "";
    return (await client.getCookie()) ?? "";
  } catch {
    return "";
  }
}

configureApi({ getCookie: getAuthCookieHeader });
