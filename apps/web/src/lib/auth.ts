import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins/captcha";
import { expo } from "@better-auth/expo";
import { cookies } from "next/headers";
import type { Lang } from "@civic/core";
import { t, translator } from "@civic/i18n";
import { prisma } from "@civic/db";
import { LANG_COOKIE, resolveLang } from "@/lib/i18n";
import { emailLayout, isEmailConfigured, sendEmail } from "@/lib/email";
import { isCaptchaConfigured } from "@/lib/captcha";
import { betterAuthRateLimitStorage } from "@/lib/ip-rate-limit";

/**
 * Email addresses that get the ADMIN role automatically.
 * Comma-separated, case-insensitive, whitespace-trimmed. Empty = nobody.
 * Removing an address here does NOT demote the account — demotion stays manual.
 */
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && ADMIN_EMAILS.has(email.trim().toLowerCase()));
}

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

const MOBILE_SCHEME = (process.env.MOBILE_SCHEME ?? "civic").trim() || "civic";

function cookieLang(request?: Request): Lang | null {
  try {
    const cookie = request?.headers.get("cookie") ?? "";
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([^;]+)`));
    if (match) return resolveLang(decodeURIComponent(match[1]));
  } catch {
    // Outside a request context: fall back to the default.
  }
  return null;
}

async function emailLangFor(userId: string, request?: Request): Promise<Lang> {
  const settings = await prisma.userSettings.findUnique({
    where: { userId },
    select: { uiLanguage: true },
  });
  if (settings?.uiLanguage) return resolveLang(settings.uiLanguage);
  return cookieLang(request) ?? "fr";
}

function envPositiveInt(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

const RATE_LIMIT_ENABLED =
  process.env.RATE_LIMIT_ENABLED === "1"
    ? true
    : process.env.RATE_LIMIT_ENABLED === "0"
      ? false
      : process.env.NODE_ENV === "production";
const RATE_LIMIT_SIGNIN_MAX = envPositiveInt("RATE_LIMIT_SIGNIN_MAX", 10);
const RATE_LIMIT_SIGNIN_WINDOW = envPositiveInt("RATE_LIMIT_SIGNIN_WINDOW", 60);
const RATE_LIMIT_ACTION_MAX = envPositiveInt("RATE_LIMIT_ACTION_MAX", 5);
const RATE_LIMIT_ACTION_WINDOW = envPositiveInt("RATE_LIMIT_ACTION_WINDOW", 300);

async function requestLang(fallback?: string | null) {
  let lang = resolveLang(fallback);
  try {
    const cookieStore = await cookies();
    const cookieLang = cookieStore.get(LANG_COOKIE)?.value;
    if (cookieLang) lang = resolveLang(cookieLang);
  } catch {
    // Outside a request context: fall back to the provided default.
  }
  return lang;
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [`${MOBILE_SCHEME}://`, "exp://*"],
  rateLimit: {
    enabled: RATE_LIMIT_ENABLED,
    window: RATE_LIMIT_SIGNIN_WINDOW,
    max: RATE_LIMIT_SIGNIN_MAX * 12,
    customStorage: betterAuthRateLimitStorage,
    customRules: {
      "/sign-in/email": { window: RATE_LIMIT_SIGNIN_WINDOW, max: RATE_LIMIT_SIGNIN_MAX },
      "/sign-in/social": { window: RATE_LIMIT_SIGNIN_WINDOW, max: RATE_LIMIT_SIGNIN_MAX },
      "/sign-up/email": { window: RATE_LIMIT_SIGNIN_WINDOW, max: RATE_LIMIT_SIGNIN_MAX },
      "/request-password-reset": { window: RATE_LIMIT_ACTION_WINDOW, max: RATE_LIMIT_ACTION_MAX },
      "/reset-password": { window: RATE_LIMIT_ACTION_WINDOW, max: RATE_LIMIT_ACTION_MAX },
      "/send-verification-email": { window: RATE_LIMIT_ACTION_WINDOW, max: RATE_LIMIT_ACTION_MAX },
      "/change-password": { window: RATE_LIMIT_ACTION_WINDOW, max: RATE_LIMIT_ACTION_MAX },
      "/link-social": { window: RATE_LIMIT_ACTION_WINDOW, max: RATE_LIMIT_ACTION_MAX * 2 },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: isEmailConfigured(),
    sendResetPassword: async ({ user, url }, request) => {
      const lang = await emailLangFor(user.id, request);
      const tr = translator(lang);
      const ok = await sendEmail({
        to: user.email,
        subject: tr("auth.resetEmailSubject"),
        html: emailLayout(
          tr("auth.resetEmailTitle"),
          [tr("auth.resetEmailIntro"), tr("auth.resetEmailExpiry")],
          { href: url, label: tr("auth.resetEmailCta") },
          lang,
        ),
      });
      if (!ok) console.error("Password reset email not sent", user.id);
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    sendVerificationEmail: async ({ user, url }, request) => {
      if (!isEmailConfigured()) return;
      const lang = await emailLangFor(user.id, request);
      const tr = translator(lang);
      const ok = await sendEmail({
        to: user.email,
        subject: tr("auth.verifyEmailSubject"),
        html: emailLayout(
          tr("auth.verifyEmailTitle"),
          [tr("auth.verifyEmailIntro"), tr("auth.verifyEmailExpiry")],
          { href: url, label: tr("auth.verifyEmailCta") },
          lang,
        ),
      });
      if (!ok) console.error("Verification email not sent", user.id);
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      enabled: isGoogleConfigured(),
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "LEARNER",
        input: false,
      },
    },
    deleteUser: {
      enabled: true,
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        // Promote at creation so the first session already carries the role.
        before: async (user) => {
          const site = await prisma.siteSetting.findUnique({
            where: { id: "default" },
            select: { registrationEnabled: true, defaultUiLanguage: true },
          });
          if (site && !site.registrationEnabled && !isAdminEmail(user.email)) {
            const lang = await requestLang(site.defaultUiLanguage);
            throw new APIError("FORBIDDEN", { message: t(lang, "auth.registrationClosedBody") });
          }
          if (!isAdminEmail(user.email)) return;
          return { data: { ...user, role: "ADMIN" } };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { email: true, role: true, status: true },
          });

          if (user && user.status !== "ACTIVE") {
            const site = await prisma.siteSetting.findUnique({
              where: { id: "default" },
              select: { defaultUiLanguage: true },
            });
            const lang = await requestLang(site?.defaultUiLanguage);
            const messageKey =
              user.status === "SUSPENDED" ? "auth.accountSuspended" : "auth.accountInactive";
            throw new APIError("FORBIDDEN", { message: t(lang, messageKey) });
          }

          // Covers accounts that existed before ADMIN_EMAILS was configured.
          if (
            ADMIN_EMAILS.size === 0 ||
            !user ||
            user.role === "ADMIN" ||
            !isAdminEmail(user.email)
          ) {
            return;
          }
          await prisma.user.update({
            where: { id: session.userId },
            data: { role: "ADMIN" },
          });
        },
        after: async (session) => {
          try {
            const now = new Date();
            const cutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            const meta = session as typeof session & {
              ipAddress?: string | null;
              userAgent?: string | null;
            };
            const user = await prisma.user.findUnique({
              where: { id: session.userId },
              select: { role: true },
            });
            await prisma.$transaction(async (tx) => {
              await tx.user.update({
                where: { id: session.userId },
                data: { lastLoginAt: now, loginCount: { increment: 1 } },
              });
              await tx.loginEvent.create({
                data: {
                  userId: session.userId,
                  ipAddress: meta.ipAddress ?? null,
                  userAgent: meta.userAgent ?? null,
                  createdAt: now,
                },
              });
              await tx.loginEvent.deleteMany({
                where: { userId: session.userId, createdAt: { lt: cutoff } },
              });
              if (user && user.role === "LEARNER") {
                await tx.session.deleteMany({
                  where: { userId: session.userId, id: { not: session.id } },
                });
              }
            });
          } catch (error) {
            console.error("Failed to track login or revoke other sessions", error);
          }
        },
      },
    },
  },
  plugins: [
    ...(isCaptchaConfigured()
      ? [
          captcha({
            provider: "cloudflare-turnstile",
            secretKey: process.env.TURNSTILE_SECRET_KEY ?? "",
          }),
        ]
      : []),
    expo(),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
