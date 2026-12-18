import Link from "next/link";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SiteFooter } from "@/components/site-footer";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = getT(lang);

  return (
    <div className="flex min-h-dvh flex-col bg-stone-50">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" aria-label="Civic">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-xs font-bold text-muted hover:text-ink sm:block"
            >
              {t("legal.backHome")}
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {lang !== "fr" ? (
          <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs font-semibold text-amber-800">
            {t("legal.frenchNotice")}
          </p>
        ) : null}
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
