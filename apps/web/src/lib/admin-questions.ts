import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";

type TrMap = Partial<Record<Lang, string>>;

export interface QuestionPayload {
  kind?: "KNOWLEDGE" | "SITUATION";
  status?: string;
  submoduleId?: string;
  text?: TrMap;
  explanation?: TrMap;
  options?: { isCorrect?: boolean; text?: TrMap }[];
}

const LANG_KEYS: { lang: Lang; key: string }[] = [
  { lang: "fr", key: "Fr" },
  { lang: "bn", key: "Bn" },
  { lang: "en", key: "En" },
  { lang: "ar", key: "Ar" },
  { lang: "ps", key: "Ps" },
];

function columns(map: TrMap | undefined, prefix: string) {
  const out: Record<string, string | null> = {};
  for (const { lang, key } of LANG_KEYS) {
    const value = map?.[lang];
    out[`${prefix}${key}`] = value && value.trim() ? value.trim() : null;
  }
  return out;
}

export function validatePayload(payload: QuestionPayload): string | null {
  if (!payload.submoduleId) return "submoduleId required";
  if (!payload.text?.fr?.trim()) return "French question text required";
  if (!Array.isArray(payload.options) || payload.options.length !== 4) {
    return "Exactly four options are required";
  }
  if (!payload.options.every((option) => option.text?.fr?.trim())) {
    return "Every option needs French text";
  }
  const correct = payload.options.filter((option) => option.isCorrect).length;
  if (correct !== 1) return "Exactly one option must be correct";
  return null;
}

export async function createQuestion(payload: QuestionPayload) {
  const textColumns = columns(payload.text, "text");
  const explanationColumns = columns(payload.explanation, "explanation");

  return prisma.question.create({
    data: {
      kind: payload.kind ?? "KNOWLEDGE",
      status: (payload.status as "DRAFT" | "REVIEW" | "PUBLISHED" | "RETIRED") ?? "PUBLISHED",
      textFr: payload.text!.fr!,
      textBn: textColumns.textBn,
      textEn: textColumns.textEn,
      textAr: textColumns.textAr,
      textPs: textColumns.textPs,
      explanationFr: explanationColumns.explanationFr,
      explanationBn: explanationColumns.explanationBn,
      explanationEn: explanationColumns.explanationEn,
      explanationAr: explanationColumns.explanationAr,
      explanationPs: explanationColumns.explanationPs,
      submodules: { create: [{ submoduleId: payload.submoduleId! }] },
      options: {
        create: (payload.options ?? []).map((option, index) => {
          const optionColumns = columns(option.text, "text");
          return {
            ord: index + 1,
            isCorrect: Boolean(option.isCorrect),
            textFr: option.text?.fr ?? "",
            textBn: optionColumns.textBn,
            textEn: optionColumns.textEn,
            textAr: optionColumns.textAr,
            textPs: optionColumns.textPs,
          };
        }),
      },
    },
  });
}

export async function updateQuestion(id: string, payload: QuestionPayload) {
  const textColumns = columns(payload.text, "text");
  const explanationColumns = columns(payload.explanation, "explanation");

  await prisma.$transaction([
    prisma.question.update({
      where: { id },
      data: {
        ...(payload.kind ? { kind: payload.kind } : {}),
        ...(payload.status
          ? { status: payload.status as "DRAFT" | "REVIEW" | "PUBLISHED" | "RETIRED" }
          : {}),
        textFr: payload.text?.fr ?? "",
        textBn: textColumns.textBn,
        textEn: textColumns.textEn,
        textAr: textColumns.textAr,
        textPs: textColumns.textPs,
        explanationFr: explanationColumns.explanationFr,
        explanationBn: explanationColumns.explanationBn,
        explanationEn: explanationColumns.explanationEn,
        explanationAr: explanationColumns.explanationAr,
        explanationPs: explanationColumns.explanationPs,
        version: { increment: 1 },
      },
    }),
    prisma.questionSubmodule.deleteMany({ where: { questionId: id } }),
    prisma.questionSubmodule.create({
      data: { questionId: id, submoduleId: payload.submoduleId! },
    }),
    prisma.option.deleteMany({ where: { questionId: id } }),
  ]);

  for (const [index, option] of (payload.options ?? []).entries()) {
    const optionColumns = columns(option.text, "text");
    await prisma.option.create({
      data: {
        questionId: id,
        ord: index + 1,
        isCorrect: Boolean(option.isCorrect),
        textFr: option.text?.fr ?? "",
        textBn: optionColumns.textBn,
        textEn: optionColumns.textEn,
        textAr: optionColumns.textAr,
        textPs: optionColumns.textPs,
      },
    });
  }

  return prisma.question.findUnique({ where: { id } });
}
