import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthHero } from "@/components/auth-hero";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";
import { isGoogleConfigured } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getInitialDarkMode } from "@/lib/theme";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.loginTitle") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; verified?: string }>;
}) {
  const session = await getSession();
  if (session?.user) {
    const role = (session.user as { role?: string }).role;
    redirect(isAdminRole(role) ? "/admin" : "/dashboard");
  }

  const lang = await getLang();
  const t = getT(lang);
  const params = await searchParams;
  const errorCode = params?.error;
  const initialError =
    errorCode === "account_not_linked"
      ? t("auth.googleAccountExists")
      : errorCode === "INVALID_TOKEN" || errorCode === "TOKEN_EXPIRED"
        ? t("auth.verifyLinkInvalid")
        : errorCode
          ? t("auth.googleFailed")
          : undefined;
  const initialSuccess =
    params?.verified === "1" && !errorCode ? t("auth.emailVerifiedSuccess") : undefined;
  const initialDark = await getInitialDarkMode();

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-2">
      <AuthHero
        title={t("auth.loginHeroTitle")}
        body={t("auth.loginHeroBody")}
        footnote={t("auth.heroDisclaimer")}
      />

      <div className="relative flex items-center justify-center px-5 py-16">
        <Link href="/" className="absolute start-5 top-5 lg:hidden" aria-label="Civic">
          <Logo />
        </Link>
        <div className="absolute end-5 top-5">
          <DarkModeToggle initialDark={initialDark} />
        </div>
        <AuthForm
          mode="login"
          googleEnabled={isGoogleConfigured()}
          initialError={initialError}
          initialSuccess={initialSuccess}
        />
      </div>
    </div>
  );
}
