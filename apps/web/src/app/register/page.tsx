import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";
import { MaintenanceScreen } from "@/components/maintenance-screen";
import { getSession, isAdminRole } from "@/lib/session";
import { isGoogleConfigured } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/site-settings";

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

  const site = await getSiteSettings();
  if (site.maintenanceMode) {
    return <MaintenanceScreen lang={lang} message={site.maintenanceMessage} />;
  }
  if (!site.registrationEnabled) {
    return (
      <div className="grid min-h-dvh place-items-center bg-stone-50 px-4 py-12">
        <div className="card w-full max-w-md p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <Lock className="size-5" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
            {t("auth.registrationClosedTitle")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("auth.registrationClosedBody")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
            >
              {t("nav.signIn")}
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              {t("nav.home")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-12">
        <AuthForm mode="register" googleEnabled={isGoogleConfigured()} />
      </div>

      <div className="relative hidden overflow-hidden bg-stone-950 lg:block">
        <div
          aria-hidden
          className="absolute inset-0 [background:radial-gradient(70%_60%_at_30%_10%,var(--color-brand-700),transparent_65%),radial-gradient(50%_50%_at_90%_90%,#065f4655,transparent_70%)]"
        />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <div className="flex justify-end">
            <Link href="/" className="[&_span]:text-white">
              <Logo />
            </Link>
          </div>
          <div>
            <p className="text-3xl font-extrabold leading-tight text-balance">
              {t("auth.registerHeroTitle")}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300">
              {t("auth.registerHeroBody")}
            </p>
          </div>
          <p className="text-xs text-stone-500">Civic · 2026</p>
        </div>
      </div>
    </div>
  );
}
