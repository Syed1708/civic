import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { AuthHero } from "@/components/auth-hero";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { Logo } from "@/components/logo";
import { MaintenanceScreen } from "@/components/maintenance-screen";
import { getSession, isAdminRole } from "@/lib/session";
import { isGoogleConfigured } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/site-settings";
import { getInitialDarkMode } from "@/lib/theme";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.registerTitle") };
}

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.user) {
    const role = (session.user as { role?: string }).role;
    redirect(isAdminRole(role) ? "/admin" : "/dashboard");
  }

  const lang = await getLang();
  const t = getT(lang);
  const initialDark = await getInitialDarkMode();

  const site = await getSiteSettings();
  if (site.maintenanceMode) {
    return <MaintenanceScreen lang={lang} message={site.maintenanceMessage} />;
  }
  if (!site.registrationEnabled) {
    return (
      <div className="relative grid min-h-dvh place-items-center bg-canvas px-4 py-12">
        <div className="absolute end-5 top-5">
          <DarkModeToggle initialDark={initialDark} />
        </div>
        <div className="card w-full max-w-md p-7 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-brand-200/80 bg-brand-50 text-accent">
            <Lock className="size-5" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold leading-tight tracking-tight text-ink">
            {t("auth.registrationClosedTitle")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("auth.registrationClosedBody")}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {t("nav.signIn")}
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
            >
              {t("nav.home")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-2">
      <div className="relative flex items-center justify-center px-5 py-16">
        <Link href="/" className="absolute start-5 top-5 lg:hidden" aria-label="Civic">
          <Logo />
        </Link>
        <div className="absolute end-5 top-5">
          <DarkModeToggle initialDark={initialDark} />
        </div>
        <AuthForm mode="register" googleEnabled={isGoogleConfigured()} />
      </div>

      <AuthHero
        align="end"
        title={t("auth.registerHeroTitle")}
        body={t("auth.registerHeroBody")}
        footnote="Civic · 2026"
      />
    </div>
  );
}
