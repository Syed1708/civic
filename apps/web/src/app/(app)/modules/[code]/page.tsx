import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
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
            <li key={sub.code}>
              {sub.questionCount === 0 ? (
                <div className="card flex items-center justify-between gap-3 p-4 opacity-60">
                  <div>
                    <p className="text-sm font-semibold text-ink">{sub.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{t("train.empty")}</p>
                  </div>
                  {sub.examQuota > 0 ? <Badge>x{sub.examQuota}</Badge> : null}
                </div>
              ) : (
                <Link
                  href={`/practice/${mod.code}/${sub.code}`}
                  className="card lift flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{sub.label}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {sub.questionCount} {t("common.questions")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {sub.examQuota > 0 ? <Badge tone="brand">x{sub.examQuota}</Badge> : null}
                    <ArrowRight className="size-4 text-stone-300" />
                  </div>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
