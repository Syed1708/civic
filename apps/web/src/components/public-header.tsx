"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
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
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { getT } from "@/lib/i18n";
import {
  ALL_PUBLIC_PAGES,
  type PublicPageKey,
  type PublicPages,
} from "@/lib/public-pages";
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
  pages = ALL_PUBLIC_PAGES,
  initialDark = false,
}: {
  lang: SeoLocale;
  user?: { name?: string | null; email?: string | null } | null;
  pages?: PublicPages;
  initialDark?: boolean;
}) {
  const t = getT(lang);
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const allLinks: {
    href: string;
    label: string;
    icon: LucideIcon;
    page: PublicPageKey;
  }[] = [
    {
      href: localePath(lang, "/examen-civique"),
      label: t("nav.examGuide"),
      icon: BookOpen,
      page: "examGuide",
    },
    { href: localePath(lang, "/reponses"), label: t("nav.answers"), icon: FileText, page: "answers" },
    {
      href: localePath(lang, "/ressources"),
      label: t("nav.resources"),
      icon: BookMarked,
      page: "resources",
    },
    {
      href: localePath(lang, "/organismes"),
      label: t("nav.organisations"),
      icon: Building2,
      page: "organismes",
    },
    { href: localePath(lang, "/a-propos"), label: t("nav.about"), icon: HelpCircle, page: "about" },
  ];
  const links = allLinks.filter((link) => pages[link.page]);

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
    <header className="sticky top-0 z-30 border-b border-line/80 bg-surface/85 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" aria-label="Civic">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex h-10 items-center rounded-xl px-3 text-sm font-semibold transition-colors",
                  active
                    ? "bg-brand-50 text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <DarkModeToggle initialDark={initialDark} />
          <div
            className="relative"
            onKeyDown={(event) => {
              if (event.key === "Escape") setLangOpen(false);
            }}
          >
            <button
              type="button"
              onClick={() => setLangOpen((value) => !value)}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={t("common.language")}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink-soft transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink sm:px-3"
            >
              <Globe className="size-4 text-muted" />
              <span className="hidden sm:inline">{LANG_LABELS[lang].native}</span>
              <ChevronDown
                className={cn(
                  "size-3.5 text-muted transition-transform duration-150",
                  langOpen && "rotate-180",
                )}
              />
            </button>

            {langOpen ? (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <ul
                  role="listbox"
                  className="absolute end-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
                >
                  {SEO_LOCALES.map((code) => (
                    <li key={code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={code === lang}
                        onClick={() => switchLocale(code)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm transition-colors hover:bg-surface-muted",
                          code === lang ? "font-semibold text-accent" : "text-ink-soft",
                        )}
                      >
                        <span>{LANG_LABELS[code].native}</span>
                        {code === lang ? <Check className="size-4 text-accent" /> : null}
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
                className="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink sm:inline-flex"
              >
                {t("nav.dashboard")}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title={t("nav.signOut")}
                aria-label={t("nav.signOut")}
                className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-bad-500/40 hover:bg-bad-50 hover:text-bad-700"
              >
                <LogOut className="size-[18px]" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink sm:inline-flex"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="hidden h-10 items-center whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover sm:inline-flex"
              >
                {t("nav.signUp")}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={t("common.menu")}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-muted md:hidden"
          >
            {open ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-0.5">
            {links.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-brand-50 text-accent"
                      : "text-ink-soft hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  <link.icon className="size-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
          {user ? (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink"
              >
                {t("nav.dashboard")}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink-soft"
              >
                {t("nav.signOut")}
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white"
              >
                {t("nav.signUp")}
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}
