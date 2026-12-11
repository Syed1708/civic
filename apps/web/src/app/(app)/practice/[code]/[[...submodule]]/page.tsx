import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getQuestionsForModule, getQuestionsForSubmodule, getModuleByCode } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { PracticeRunner } from "@/components/practice-runner";

export default async function PracticePage({
  params,
}: {
  params: Promise<{ code: string; submodule?: string[] }>;
}) {
  const session = await requireAuth();
  const { code, submodule } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mod = await getModuleByCode(code, lang);
  if (!mod) notFound();

  const submoduleCode = submodule?.[0];
  const questions = submoduleCode
    ? await getQuestionsForSubmodule(submoduleCode)
    : await getQuestionsForModule(code);

  if (questions.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <p className="text-sm text-muted">{t("train.empty")}</p>
        <Link href={`/modules/${code}`} className="mt-4 inline-block text-sm font-bold text-brand-700">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  const settings = await getSettings(session.user.id, lang);

  return (
    <div className="animate-in space-y-5">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <Link
          href={`/modules/${code}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {mod.label}
        </Link>
        <span className="text-xs font-semibold text-muted">{t("train.instant")}</span>
      </div>

      <PracticeRunner
        questions={questions}
        lang={lang}
        settings={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
        }}
        backHref={`/modules/${code}`}
        canPersist
      />
    </div>
  );
}
