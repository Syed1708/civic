"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Box,
  ClipboardList,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  soon?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/modules", label: "Modules", icon: Layers },
  { href: "/admin/submodules", label: "Sous-modules", icon: Box },
  { href: "/admin/questions", label: "Questions", icon: ListChecks },
  { href: "/admin/theory", label: "Théorie", icon: BookOpen, soon: true },
  { href: "/admin/mock-tests", label: "Examens blancs", icon: ClipboardList, soon: true },
  { href: "/admin/users", label: "Utilisateurs", icon: Users, soon: true },
  { href: "/admin/settings", label: "Paramètres", icon: Settings, soon: true },
];

export function AdminShell({
  user,
  children,
}: {
  user: { name?: string | null; email?: string | null; role?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const navigation = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const inner = (
          <>
            <Icon className="size-4 shrink-0" />
            <span className="flex-1 text-left">{item.label}</span>
            {item.soon ? (
              <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                Soon
              </span>
            ) : null}
          </>
        );

        if (item.soon) {
          return (
            <span
              key={item.href}
              className="flex cursor-default items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-stone-400"
            >
              {inner}
            </span>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? "bg-brand-50 text-brand-800"
                : "text-ink-soft hover:bg-stone-100 hover:text-ink",
            )}
          >
            {inner}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-stone-50">
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-stone-950/30 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-white transition-transform md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link href="/admin" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fermer"
            className="grid size-8 place-items-center rounded-lg border border-line text-muted md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-line px-4 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-800">
            <ShieldCheck className="size-3" />
            Administration
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{navigation}</div>

        <div className="border-t border-line p-3">
          <p className="truncate px-2 text-xs font-semibold text-ink-soft">
            {user.name || user.email}
          </p>
          <p className="truncate px-2 text-[11px] uppercase tracking-wide text-muted">
            {user.role}
          </p>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Menu"
            className="grid size-9 place-items-center rounded-lg border border-line bg-white text-ink-soft md:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleSignOut}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-bad-500/40 hover:text-bad-700"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
