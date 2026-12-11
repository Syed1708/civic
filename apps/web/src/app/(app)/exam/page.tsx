import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getAllPublishedQuestions } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { ExamRunner } from "@/components/exam-runner";
import { buildExam } from "@civic/core";

export const metadata = { title: "Examen blanc" };

export default async function ExamPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const [allQuestions, settings] = await Promise.all([
    getAllPublishedQuestions(),
    getSettings(session.user.id, lang),
  ]);

  const exam = buildExam(allQuestions, { seed: Math.floor(Math.random() * 2 ** 31) });

  return (
    <div className="animate-in space-y-5">
      <header className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("exam.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("exam.subtitle")}</p>
        <p className="mt-1 text-xs text-muted">{t("exam.skipNote")}</p>
      </header>

      <ExamRunner
        questions={exam}
        lang={lang}
        settings={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
        }}
      />
    </div>
  );
}
