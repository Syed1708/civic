import { redirect } from "next/navigation";
import { UserRound } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getPremiumStatus } from "@/lib/access";
import { isGoogleConfigured } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { ProfileNameForm } from "@/components/profile-name-form";
import { ProfileSecurity } from "@/components/profile-security";
import { ProfileDangerZone } from "@/components/profile-danger-zone";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("profile.title") };
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; verified?: string }>;
}) {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const params = await searchParams;

  const [user, accounts, premium] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        image: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        loginCount: true,
      },
    }),
    prisma.account.findMany({
      where: { userId: session.user.id },
      select: { providerId: true },
    }),
    getPremiumStatus(session.user.id),
  ]);

  if (!user) redirect("/login");

  const providerIds = new Set(accounts.map((account) => account.providerId));
  const hasPassword = providerIds.has("credential");
  const hasGoogle = providerIds.has("google");
  const googleEnabled = isGoogleConfigured();
  const emailConfigured = isEmailConfigured();
  const verifySucceeded = params?.verified === "1" && !params?.error;
  const verifyFailed = Boolean(params?.error) && params?.verified === "1";
  const linkError = Boolean(params?.error) && params?.verified !== "1";

  const formatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const roleKey =
    user.role === "ADMIN" ? "role.admin" : user.role === "EDITOR" ? "role.editor" : "role.learner";
  const initials = (user.name || user.email)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<UserRound className="size-5" />}
        title={t("profile.title")}
        subtitle={t("profile.subtitle")}
      />

      {verifySucceeded ? (
        <p className="rounded-xl border border-ok-200 bg-ok-50/60 p-3 text-sm font-semibold text-ok-900">
          {t("auth.emailVerifiedSuccess")}
        </p>
      ) : null}
      {verifyFailed ? (
        <p className="rounded-xl border border-bad-500/40 bg-bad-50/60 p-3 text-sm font-semibold text-bad-700">
          {t("auth.verifyLinkInvalid")}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <section className="card overflow-hidden">
          <div className="flex items-start gap-4 border-b border-line bg-brand-50/40 px-5 py-5">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt=""
                referrerPolicy="no-referrer"
                className="size-14 shrink-0 rounded-2xl object-cover ring-1 ring-line"
              />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-700 text-lg font-extrabold text-white">
                {initials || "?"}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight text-ink">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="neutral">{t(roleKey)}</Badge>
                {premium.active ? <Badge tone="brand">{t("premium.badge")}</Badge> : null}
                {user.emailVerified ? (
                  <Badge tone="ok">{t("profile.emailVerified")}</Badge>
                ) : null}
              </div>
            </div>
          </div>

          <dl className="grid gap-3 px-5 py-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-bold text-muted">{t("profile.memberSince")}</dt>
              <dd className="mt-0.5 text-ink">{formatter.format(user.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-bold text-muted">{t("profile.lastLogin")}</dt>
              <dd className="mt-0.5 text-ink">
                {user.lastLoginAt ? formatter.format(user.lastLoginAt) : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-muted">{t("profile.loginCount")}</dt>
              <dd className="mt-0.5 text-ink">{user.loginCount}</dd>
            </div>
          </dl>

          <div className="border-t border-line px-5 py-4">
            <ProfileNameForm initialName={user.name} />
          </div>
        </section>

        <ProfileSecurity
          hasPassword={hasPassword}
          hasGoogle={hasGoogle}
          googleEnabled={googleEnabled}
          emailVerified={user.emailVerified}
          email={user.email}
          emailConfigured={emailConfigured}
          linkError={linkError}
        />
      </div>

      <ProfileDangerZone email={user.email} hasPassword={hasPassword} />
    </div>
  );
}
