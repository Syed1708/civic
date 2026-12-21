"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Crown,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { localePath } from "@/lib/seo-locales";
import { cn } from "@/lib/utils";

export function SiteHeader({
  user,
  premiumActive,
}: {
  user?: { name?: string | null; email?: string | null; role?: string | null } | null;
  premiumActive?: boolean;
}) {
  const { t, lang } = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const appLinks = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard, auth: true },
    { href: "/modules", label: t("nav.modules"), icon: BookOpen, auth: true },
    { href: "/theory", label: t("nav.theory"), icon: FileText, auth: true },
    { href: "/exam", label: t("nav.exam"), icon: ClipboardCheck, auth: true },
    { href: "/progress", label: t("nav.progress"), icon: LineChart, auth: true },
    { href: "/premium", label: t("nav.premium"), icon: Crown, auth: true },
    { href: "/settings", label: t("nav.settings"), icon: Settings, auth: true },
  ].filter((link) => !link.auth || user);

  const links = user
    ? appLinks
    : [
        { href: localePath(lang, "/examen-civique"), label: t("nav.examGuide"), icon: BookOpen },
        { href: localePath(lang, "/reponses"), label: t("nav.answers"), icon: FileText },
        { href: localePath(lang, "/ressources"), label: t("nav.resources"), icon: BookMarked },
        { href: localePath(lang, "/a-propos"), label: t("nav.about"), icon: HelpCircle },
      ];

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center gap-6 px-4 sm:px-6">
        <Link href={user ? "/dashboard" : "/"} aria-label="Civic">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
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
          <LanguageSwitcher />

          {user ? (
            <>
              {premiumActive ? (
                <span className="hidden items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700 sm:inline-flex">
                  <Crown className="size-3" />
                  {t("premium.badge")}
                </span>
              ) : null}
              <span className="hidden max-w-32 truncate text-sm font-semibold text-ink-soft sm:block">
                {user.name || user.email}
              </span>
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
            onClick={() => setOpen((v) => !v)}
            aria-label={t("common.menu")}
            className="grid size-9 place-items-center rounded-lg border border-line bg-white text-ink-soft md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open && links.length > 0 ? (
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
