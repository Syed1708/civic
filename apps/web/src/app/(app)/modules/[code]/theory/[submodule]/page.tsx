import type { Localized } from "@civic/core";
import { isRtl, resolve } from "@civic/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Play } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getModuleByCode, getPublishedTheory } from "@/lib/content";
import { ModuleIcon } from "@/components/module-icon";
import { PremiumLock } from "@/components/premium-lock";
import { RichContent } from "@/components/rich-content";

export default async function SubmoduleTheoryPage({
  params,
}: {
  params: Promise<{ code: string; submodule: string }>;
}) {
  const session = await requireAuth();
  const { code, submodule } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mod = await getModuleByCode(code, lang);
  if (!mod) notFound();

  const sub = mod.submodules.find((row) => row.code === submodule);
  if (!sub) notFound();

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  if (!access.accessible[mod.code]) {
    return (
      <div className="animate-in space-y-6">
        <Link
          href={`/modules/${mod.code}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {mod.label}
        </Link>
        <PremiumLock title={mod.label} />
      </div>
    );
  }

  const theory = await getPublishedTheory(submodule);

  const theorySubmodules = mod.submodules.filter((row) => row.hasTheory);
  const currentIndex = theorySubmodules.findIndex((row) => row.code === submodule);
  const previousSub = currentIndex > 0 ? theorySubmodules[currentIndex - 1] : null;
  const nextSub =
    currentIndex >= 0 && currentIndex < theorySubmodules.length - 1
      ? theorySubmodules[currentIndex + 1]
      : null;

  const title = theory ? resolve(theory.title as Localized, lang) : "";
  const body = theory ? resolve(theory.body as Localized, lang) : "";

  return (
    <div className="animate-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <Link
          href={`/modules/${mod.code}`}
          className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {mod.label}
        </Link>
        <Link href="/theory" className="text-brand-700 hover:underline">
          {t("theory.back")}
        </Link>
      </div>

      <header className="card overflow-hidden">
        <div className="flex items-start gap-4 p-5 sm:p-6">
          <ModuleIcon icon={mod.icon} color={mod.color} />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
              {sub.label}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {title || sub.label}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted">
              {theory?.readingMinutes != null ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  {theory.readingMinutes} {t("common.min")}
                </span>
              ) : null}
              <span>{mod.label}</span>
            </div>
          </div>
        </div>
      </header>

      {theory ? (
        <article className="card p-6 sm:p-8" dir={isRtl(lang) ? "rtl" : "ltr"}>
          <RichContent html={body} />
        </article>
      ) : (
        <p className="card p-8 text-center text-sm text-muted">
          {t("theory.emptySubmodule")}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/practice/${mod.code}/${sub.code}`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
        >
          <Play className="size-4" />
          {t("train.start")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {previousSub ? (
            <Link
              href={`/modules/${mod.code}/theory/${previousSub.code}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50/40"
            >
              <ArrowLeft className="size-3.5" />
              {t("theory.previous")}
            </Link>
          ) : null}
          {nextSub ? (
            <Link
              href={`/modules/${mod.code}/theory/${nextSub.code}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50/40"
            >
              {t("theory.next")}
              <ArrowRight className="size-3.5" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
