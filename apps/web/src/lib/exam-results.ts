import "server-only";
import {
  PASS_RATIO,
  type AttemptModuleBreakdownPayload,
  type AttemptResultPayload,
  type AttemptReviewAnswerPayload,
  type ExamOption,
  type Lang,
  type Localized,
  type MediaAsset,
} from "@civic/core";
import { prisma } from "@civic/db";
import { pickLabel } from "@/lib/labels";
import { getSettings } from "@/lib/settings";

function readPassRatio(config: unknown): number {
  if (config && typeof config === "object" && "passRatio" in config) {
    const ratio = (config as { passRatio?: unknown }).passRatio;
    if (typeof ratio === "number" && ratio > 0 && ratio <= 1) return ratio;
  }
  return PASS_RATIO;
}

function readMockTestNumber(config: unknown): number | null {
  if (config && typeof config === "object" && "mockTestNumber" in config) {
    const value = (config as { mockTestNumber?: unknown }).mockTestNumber;
    if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  }
  return null;
}

export async function getAttemptResult(
  attemptId: string,
  userId: string,
  lang: Lang,
): Promise<AttemptResultPayload | null> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      examType: true,
      answers: {
        include: {
          question: {
            include: {
              options: true,
              media: { orderBy: { position: "asc" } },
              submodules: { include: { submodule: { include: { module: true } } } },
            },
          },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== userId) return null;

  const settings = await getSettings(userId, lang);
  const sortedAnswers = [...attempt.answers].sort((a, b) => a.position - b.position);
  const score = attempt.score ?? 0;
  const total = attempt.total;
  const passRatio = readPassRatio(attempt.config);
  const mockTestNumber = readMockTestNumber(attempt.config);
  const passed = attempt.passed ?? (total > 0 && score / total >= passRatio);

  const contentSettings = mockTestNumber
    ? { questionLanguage: "fr" as const, showFrench: true, showTranslation: false }
    : {
        questionLanguage: settings.questionLanguage,
        showFrench: settings.showFrench,
        showTranslation: settings.showTranslation,
      };

  const byModuleMap = new Map<string, AttemptModuleBreakdownPayload>();
  for (const row of sortedAnswers) {
    const submodules = [...row.question.submodules].sort((a, b) =>
      a.submodule.code.localeCompare(b.submodule.code),
    );
    const moduleRow = submodules[0]?.submodule.module;
    if (!moduleRow) continue;
    const label = pickLabel(lang, moduleRow);
    const entry = byModuleMap.get(label) ?? {
      label,
      correct: 0,
      total: 0,
      earned: 0,
      points: 0,
    };
    entry.total += 1;
    entry.points += row.weight ?? 1;
    entry.earned += row.points ?? (row.isCorrect ? 1 : 0);
    if (row.isCorrect) entry.correct += 1;
    byModuleMap.set(label, entry);
  }

  const answers: AttemptReviewAnswerPayload[] = sortedAnswers.map((answer) => {
    const question = answer.question;
    const storedIds = Array.isArray(answer.optionIds) ? (answer.optionIds as string[]) : [];
    const chosenOptionIds =
      storedIds.length > 0 ? storedIds : answer.optionId ? [answer.optionId] : [];

    const text: Localized = {
      fr: question.textFr,
      bn: question.textBn,
      en: question.textEn,
      ar: question.textAr,
      ps: question.textPs,
    };
    const explanation: Localized = {
      fr: question.explanationFr ?? "",
      bn: question.explanationBn,
      en: question.explanationEn,
      ar: question.explanationAr,
      ps: question.explanationPs,
    };
    const options: ExamOption[] = [...question.options]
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
      }));
    const media: MediaAsset[] = [...question.media]
      .sort((a, b) => a.position - b.position)
      .map((asset) => ({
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
      }));

    return {
      questionId: answer.questionId,
      position: answer.position,
      isCorrect: Boolean(answer.isCorrect),
      points: answer.points ?? (answer.isCorrect ? 1 : 0),
      weight: answer.weight ?? 1,
      chosenOptionIds,
      question: {
        id: question.id,
        kind: question.kind,
        type: question.type,
        text,
        explanation,
        options,
        media,
      },
    };
  });

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    mockTestNumber,
    examTypeLabel: pickLabel(lang, attempt.examType),
    score,
    total,
    passed,
    passRatio,
    correct: sortedAnswers.filter((answer) => answer.isCorrect).length,
    byModule: [...byModuleMap.values()],
    answers,
    contentSettings,
  };
}
