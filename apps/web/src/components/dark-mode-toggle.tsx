"use client";

import { useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLang } from "@/components/language-provider";

export function DarkModeToggle({ initialDark }: { initialDark: boolean }) {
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
    try {
      await fetch("/api/account/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ darkMode: next }),
      });
    } catch {
      // Keep the local toggle even if persistence failed.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={t("settings.darkMode")}
      aria-label={t("settings.darkMode")}
      aria-pressed={dark}
      className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
