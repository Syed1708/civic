import Link from "next/link";
import { Repeat2 } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { PracticeRunner } from "@/components/practice-runner";
import type { ExamQuestion } from "@civic/core";

export const metadata = { title: "Révision" };

export default async function ReviewPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const due = await prisma.progress.findMany({
    where: { userId: session.user.id, nextReviewAt: { lte: new Date() } },
    orderBy: { nextReviewAt: "asc" },
    take: 30,
    include: {
      question: {
        include: {
          options: true,
          media: { orderBy: { position: "asc" } },
          submodules: { include: { submodule: { include: { module: true } } } },
        },
      },
    },
  });

  const questions: ExamQuestion[] = due
    .filter((row) => row.question.status === "PUBLISHED")
    .map(({ question: row }) => {
      const sub = row.submodules[0]?.submodule;
      return {
        id: row.id,
        kind: row.kind,
        type: row.type,
        moduleCode: sub?.module.code ?? "",
        submoduleCode: sub?.code ?? "",
        text: { fr: row.textFr, bn: row.textBn, en: row.textEn, ar: row.textAr, ps: row.textPs },
        explanation: {
          fr: row.explanationFr ?? "",
          bn: row.explanationBn,
          en: row.explanationEn,
          ar: row.explanationAr,
          ps: row.explanationPs,
        },
        options: row.options
          .sort((a, b) => a.ord - b.ord)
          .map((option) => ({
            id: option.id,
            ord: option.ord,
            isCorrect: option.isCorrect,
            text: {
              fr: option.textFr,
              bn: option.textBn,
              en: option.textEn,
              ar: option.textAr,
              ps: option.textPs,
            },
          })),
        media: row.media.map((asset) => ({
          id: asset.id,
          kind: asset.kind,
          url: asset.url,
          mimeType: asset.mimeType,
          alt: {
            fr: asset.altFr ?? "",
            bn: asset.altBn,
            en: asset.altEn,
            ar: asset.altAr,
            ps: asset.altPs,
          },
          text: {
            fr: asset.textFr ?? "",
            bn: asset.textBn,
            en: asset.textEn,
            ar: asset.textAr,
            ps: asset.textPs,
          },
        })),
      };
    });

  if (questions.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-700">
          <Repeat2 className="size-7" />
        </span>
        <h1 className="mt-4 text-lg font-extrabold text-ink">{t("progress.due")}</h1>
        <p className="mt-1.5 text-sm text-muted">
          Rien à réviser pour le moment. Faites un entraînement ou un examen blanc.
        </p>
        <div className="mt-5 grid gap-2">
          <Link
            href="/exam"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white hover:bg-brand-800"
          >
            {t("exam.start")}
          </Link>
          <Link
            href="/modules"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-white text-sm font-bold text-ink hover:border-brand-300"
          >
            {t("nav.modules")}
          </Link>
        </div>
      </div>
    );
  }

  const settings = await getSettings(session.user.id, lang);

  return (
    <div className="animate-in space-y-5">
      <header className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("progress.reviewNow")}</h1>
        <p className="mt-1 text-sm text-muted">
          {questions.length} {t("common.questions")}
        </p>
      </header>

      <PracticeRunner
        questions={questions}
        lang={lang}
        settings={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
        }}
        backHref="/dashboard"
        canPersist
      />
    </div>
  );
}
