import "server-only";
import { NextResponse } from "next/server";
import type {
  IsoDate,
  Lang,
  MobilePremiumStatus,
  MobileSettings,
  MobileUser,
} from "@civic/core";
import { getModuleAccessMap, type ModuleAccessMap, type PremiumStatus } from "@/lib/access";
import { getLang } from "@/lib/lang";
import { getSession } from "@/lib/session";
import { getSettings, type ResolvedSettings } from "@/lib/settings";

export type MobileAuthSession = NonNullable<Awaited<ReturnType<typeof getSession>>>;

export interface MobileContext {
  authSession: MobileAuthSession;
  userId: string;
  role: string | undefined;
  lang: Lang;
  settings: ResolvedSettings;
  access: ModuleAccessMap;
}

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function iso(value: Date | null | undefined): IsoDate | null {
  return value ? value.toISOString() : null;
}

export function serializeSettings(settings: ResolvedSettings): MobileSettings {
  return { ...settings, examDate: iso(settings.examDate) };
}

export function serializePremium(status: PremiumStatus): MobilePremiumStatus {
  return {
    active: status.active,
    unlimited: status.unlimited,
    expiresAt: iso(status.expiresAt),
    source: status.source,
    entitlementId: status.entitlementId,
  };
}

export function toMobileUser(user: {
  id: string;
  name?: string | null;
  email: string;
  image?: string | null;
  emailVerified?: boolean | null;
  role?: string | null;
}): MobileUser {
  return {
    id: user.id,
    name: user.name ?? "",
    email: user.email,
    image: user.image ?? null,
    role: user.role ?? "LEARNER",
    emailVerified: Boolean(user.emailVerified),
  };
}

export function serializeSessionInfo(session: MobileAuthSession["session"]) {
  const value = session as MobileAuthSession["session"] & {
    createdAt?: Date | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
  return {
    createdAt: iso(value.createdAt) ?? new Date().toISOString(),
    ipAddress: value.ipAddress ?? null,
    userAgent: value.userAgent ?? null,
  };
}

export function allowedModuleCodes(access: ModuleAccessMap): string[] {
  return Object.entries(access.accessible)
    .filter(([, allowed]) => allowed)
    .map(([code]) => code);
}

export function questionLanguageSettings(settings: ResolvedSettings) {
  return {
    questionLanguage: settings.questionLanguage,
    showFrench: settings.showFrench,
    showTranslation: settings.showTranslation,
  };
}

export async function requireMobileContext(): Promise<MobileContext | null> {
  const authSession = await getSession();
  if (!authSession?.user) return null;

  const userId = authSession.user.id;
  const role = (authSession.user as { role?: string | null }).role ?? undefined;
  const lang = await getLang();
  const [settings, access] = await Promise.all([
    getSettings(userId, lang),
    getModuleAccessMap(userId, role),
  ]);

  return { authSession, userId, role, lang, settings, access };
}
