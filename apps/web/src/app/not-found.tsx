import Link from "next/link";
import { Compass } from "lucide-react";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const lang = await getLang();
  const t = getT(lang);

  return (
    <div className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="card w-full max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Compass className="size-5" />
        </span>
        <p className="mt-4 text-5xl font-extrabold tracking-tight text-ink">404</p>
        <h1 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
          {t("notFound.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("notFound.body")}</p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800"
          >
            {t("notFound.home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
