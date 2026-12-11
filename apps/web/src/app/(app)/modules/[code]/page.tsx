import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Play } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleByCode } from "@/lib/content";
import { ModuleIcon } from "@/components/module-icon";
import { Badge } from "@/components/ui/badge";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await requireAuth();
  const { code } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mod = await getModuleByCode(code, lang);
  if (!mod) notFound();

  return (
    <div className="animate-in space-y-6">
      <Link
        href="/modules"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        {t("common.back")}
      </Link>

      <header className="flex items-start gap-4">
        <ModuleIcon icon={mod.icon} color={mod.color} />
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{mod.label}</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{mod.description}</p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2.5">
        <Link
          href={`/practice/${mod.code}`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
        >
          <Play className="size-4" />
          {t("train.start")} · {t("common.all")}
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-bold text-ink">{t("train.chooseSubmodule")}</h2>
        <ul className="grid gap-3 stagger sm:grid-cols-2">
          {mod.submodules.map((sub) => (
            <li key={sub.code} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{sub.label}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {sub.questionCount > 0
                      ? `${sub.questionCount} ${t("common.questions")}`
                      : t("train.empty")}
                  </p>
                </div>
                {sub.examQuota > 0 ? <Badge tone="brand">x{sub.examQuota}</Badge> : null}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {sub.hasTheory ? (
                  <Link
                    href={`/modules/${mod.code}/theory/${sub.code}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <BookOpen className="size-3.5" />
                    Théorie
                  </Link>
                ) : null}
                {sub.questionCount > 0 ? (
                  <Link
                    href={`/practice/${mod.code}/${sub.code}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-700 px-3 text-xs font-bold text-white transition-colors hover:bg-brand-800"
                  >
                    <Play className="size-3.5" />
                    {t("train.start")}
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
