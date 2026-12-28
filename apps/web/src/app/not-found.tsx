import Link from "next/link";
import { Compass } from "lucide-react";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const lang = await getLang();
  const t = getT(lang);

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-5 py-12">
      <div className="card w-full max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-brand-200/80 bg-brand-50 text-accent">
          <Compass className="size-5" />
        </span>
        <p className="mt-4 font-display text-5xl font-semibold tracking-tight text-ink">404</p>
        <h1 className="mt-2 text-xl font-semibold leading-tight tracking-tight text-ink">
          {t("notFound.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("notFound.body")}</p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            {t("notFound.home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
