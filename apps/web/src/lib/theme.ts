import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";

export const THEME_COOKIE = "civic_theme";

/** Parse the theme cookie. Returns null when the visitor has no explicit preference. */
export function resolveThemeCookie(value: string | undefined): boolean | null {
  if (value === "dark") return true;
  if (value === "light") return false;
  return null;
}

/**
 * Active theme for the current request. An explicit cookie (set by any visitor,
 * signed in or not) wins; otherwise fall back to the signed-in user's saved setting.
 */
export async function getInitialDarkMode(): Promise<boolean> {
  const cookieStore = await cookies();
  const fromCookie = resolveThemeCookie(cookieStore.get(THEME_COOKIE)?.value);
  if (fromCookie !== null) return fromCookie;

  const session = await getSession();
  if (!session?.user) return false;

  const settings = await prisma.userSettings.findUnique({
    where: { userId: session.user.id },
    select: { darkMode: true },
  });
  return Boolean(settings?.darkMode);
}
