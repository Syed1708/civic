"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Building2,
  Check,
  FileText,
  Globe,
  HelpCircle,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { LANG_LABELS } from "@civic/core";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n";
import {
  SEO_LOCALES,
  localePath,
  stripLocalePrefix,
  type SeoLocale,
} from "@/lib/seo-locales";
import { cn } from "@/lib/utils";

function setLocaleCookie(value: SeoLocale) {
  document.cookie = `civic_lang=${value};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
}

export function PublicHeader({
  lang,
  user,
}: {
  lang: SeoLocale;
  user?: { name?: string | null; email?: string | null } | null;
}) {
  const t = getT(lang);
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const links: { href: string; label: string; icon: LucideIcon }[] = [
    { href: localePath(lang, "/examen-civique"), label: t("nav.examGuide"), icon: BookOpen },
    { href: localePath(lang, "/reponses"), label: t("nav.answers"), icon: FileText },
    { href: localePath(lang, "/ressources"), label: t("nav.resources"), icon: BookMarked },
    { href: localePath(lang, "/organismes"), label: t("nav.organisations"), icon: Building2 },
    { href: localePath(lang, "/a-propos"), label: t("nav.about"), icon: HelpCircle },
  ];

  function switchLocale(next: SeoLocale) {
    setLangOpen(false);
    setOpen(false);
    const { rest } = stripLocalePrefix(pathname);
    setLocaleCookie(next);
    router.push(localePath(next, rest));
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Civic">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-brand-50 text-brand-800"
                    : "text-muted hover:bg-stone-100 hover:text-ink",
                )}
              >
                <link.icon className="size-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((value) => !value)}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={t("common.language")}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
            >
              <Globe className="size-3.5" />
              {LANG_LABELS[lang].native}
            </button>

            {langOpen ? (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <ul
                  role="listbox"
                  className="absolute end-0 z-50 mt-1.5 w-44 overflow-hidden rounded-xl border border-line bg-white p-1 shadow-lift"
                >
                  {SEO_LOCALES.map((code) => (
                    <li key={code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={code === lang}
                        onClick={() => switchLocale(code)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-sm transition-colors hover:bg-brand-50",
                          code === lang
                            ? "font-semibold text-brand-800"
                            : "text-ink-soft",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span aria-hidden>{LANG_LABELS[code].flag}</span>
                          {LANG_LABELS[code].native}
                        </span>
                        {code === lang ? <Check className="size-3.5 text-brand-600" /> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink sm:block"
              >
                {t("nav.dashboard")}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title={t("nav.signOut")}
                aria-label={t("nav.signOut")}
                className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-bad-500/40 hover:text-bad-700"
              >
                <LogOut className="size-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink sm:block"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
              >
                {t("nav.signUp")}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={t("common.menu")}
            className="grid size-9 place-items-center rounded-lg border border-line bg-white text-ink-soft md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line bg-white px-4 py-2 md:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold text-ink-soft hover:bg-stone-100"
            >
              <link.icon className="size-4" />
              {link.label}
            </Link>
          ))}
        </div>
      ) : null}
    </header>
  );
}
