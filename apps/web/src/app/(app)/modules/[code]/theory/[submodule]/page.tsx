import type { Localized } from "@civic/core";
import { isRtl, resolve } from "@civic/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleByCode, getPublishedTheory } from "@/lib/content";
import { RichContent } from "@/components/rich-content";

export default async function SubmoduleTheoryPage({
  params,
}: {
  params: Promise<{ code: string; submodule: string }>;
}) {
  await requireAuth();
  const { code, submodule } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const [mod, theory] = await Promise.all([
    getModuleByCode(code, lang),
    getPublishedTheory(submodule),
  ]);
  if (!mod) notFound();

  const sub = mod.submodules.find((row) => row.code === submodule);
  if (!sub) notFound();

  const title = theory ? resolve(theory.title as Localized, lang) : "";
  const body = theory ? resolve(theory.body as Localized, lang) : "";

  return (
    <div className="animate-in mx-auto max-w-3xl space-y-6">
      <Link
        href={`/modules/${mod.code}`}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        {mod.label}
      </Link>

      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700">{mod.label}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
          {title || sub.label}
        </h1>
        {theory?.readingMinutes != null ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
            <Clock className="size-4" />
            {theory.readingMinutes} min
          </p>
        ) : null}
      </header>

      {theory ? (
        <article
          className="card p-6"
          dir={isRtl(lang) ? "rtl" : "ltr"}
        >
          <RichContent html={body} />
        </article>
      ) : (
        <p className="card p-8 text-center text-sm text-muted">
          Aucune théorie publiée pour ce sous-module.
        </p>
      )}

      <div className="flex flex-wrap gap-2.5">
        <Link
          href={`/practice/${mod.code}/${sub.code}`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
        >
          <Play className="size-4" />
          {t("train.start")}
        </Link>
      </div>
    </div>
  );
}
