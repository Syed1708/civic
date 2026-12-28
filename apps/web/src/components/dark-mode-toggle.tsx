"use client";

import { useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLang } from "@/components/language-provider";

const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function DarkModeToggle({ initialDark = false }: { initialDark?: boolean }) {
  const { t } = useLang();
  const [dark, setDark] = useState(initialDark);
  const timer = useRef<number | null>(null);

  async function toggle() {
    const next = !dark;
    const root = document.documentElement;
    if (timer.current) window.clearTimeout(timer.current);
    root.classList.add("theme-switching");
    root.classList.toggle("dark", next);
    timer.current = window.setTimeout(() => {
      root.classList.remove("theme-switching");
      timer.current = null;
    }, 260);
    setDark(next);
    document.cookie = `civic_theme=${next ? "dark" : "light"};path=/;max-age=${THEME_COOKIE_MAX_AGE};samesite=lax`;
    try {
      await fetch("/api/account/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ darkMode: next }),
      });
    } catch {
      // Visitors are not signed in; the cookie still remembers their choice.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={t("settings.darkMode")}
      aria-label={t("settings.darkMode")}
      aria-pressed={dark}
      className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink"
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}
