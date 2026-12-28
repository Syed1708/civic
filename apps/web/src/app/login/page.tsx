import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";
import { isGoogleConfigured } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.loginTitle") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session?.user) {
    const role = (session.user as { role?: string }).role;
    redirect(isAdminRole(role) ? "/admin" : "/dashboard");
  }

  const lang = await getLang();
  const t = getT(lang);
  const params = await searchParams;
  const initialError =
    params?.error === "account_not_linked"
      ? t("auth.googleAccountExists")
      : params?.error
        ? t("auth.googleFailed")
        : undefined;

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-stone-950 lg:block">
        <div
          aria-hidden
          className="absolute inset-0 [background:radial-gradient(70%_60%_at_70%_10%,var(--color-brand-800),transparent_65%),radial-gradient(50%_50%_at_10%_90%,#1e3a8a55,transparent_70%)]"
        />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <Link href="/" className="[&_span]:text-white">
            <Logo />
          </Link>
          <div>
            <p className="text-3xl font-extrabold leading-tight text-balance">
              {t("auth.loginHeroTitle")}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300">
              {t("auth.loginHeroBody")}
            </p>
          </div>
          <p className="text-xs text-stone-500">{t("auth.heroDisclaimer")}</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <AuthForm mode="login" googleEnabled={isGoogleConfigured()} initialError={initialError} />
      </div>
    </div>
  );
}
