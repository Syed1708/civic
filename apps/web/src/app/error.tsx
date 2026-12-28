"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLang();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-5 py-12">
      <div className="card w-full max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-bad-50 text-bad-700">
          <AlertTriangle className="size-5" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
          {t("errorPage.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("errorPage.body")}</p>
        {error.digest ? (
          <p className="mt-2 font-mono text-[11px] text-muted">{error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={reset}>
            {t("errorPage.retry")}
          </Button>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-sm font-bold text-ink hover:border-brand-300"
          >
            {t("errorPage.home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
