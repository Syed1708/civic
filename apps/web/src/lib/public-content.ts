import "server-only";
import { prisma } from "@civic/db";
import type { Lang, Localized, MediaAsset, QuestionType } from "@civic/core";
import { compactLocalized, type PublicQuizQuestion } from "@/lib/public-quiz-shared";
import {
  EXAM_SLUGS,
  EXAM_SLUG_INFO,
  getExamSlugInfo,
  type ExamSlug,
} from "@/lib/seo-locales";

type ExamCode = "CSP" | "CR" | "NAT";

export function examPoolWhere(code: ExamCode) {
  const prefixes =
    code === "NAT"
      ? ["examen-civique-2026:NAT:"]
      : ["examen-civique-2026:NAT:", `examen-civique-2026:${code}:`];
  return {
    status: "PUBLISHED" as const,
    kind: "KNOWLEDGE" as const,
    OR: prefixes.map((prefix) => ({ sourceRef: { startsWith: prefix } })),
  };
}

interface FlatText {
  fr: string | null | undefined;
  bn?: string | null;
  en?: string | null;
  ar?: string | null;
  ps?: string | null;
}

function localized(lang: Lang, source: FlatText): Localized {
  return compactLocalized(lang, {
    fr: source.fr ?? "",
    bn: source.bn,
    en: source.en,
    ar: source.ar,
    ps: source.ps,
  });
}

interface LabelColumns {
  labelFr: string;
  labelBn: string;
  labelEn: string;
  labelAr: string;
}

function pickLabel(lang: Lang, row: LabelColumns): string {
  if (lang === "fr") return row.labelFr;
  const value = { bn: row.labelBn, en: row.labelEn, ar: row.labelAr, ps: null }[lang];
  return value && value.trim() ? value : row.labelFr;
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface PublicExamType {
  slug: ExamSlug;
  code: ExamCode;
  label: string;
  minLevel: string;
}

export async function getPublicExamType(lang: Lang, slug: ExamSlug): Promise<PublicExamType> {
  const info = EXAM_SLUG_INFO[slug];
  const row = await prisma.examType.findUnique({
    where: { code: info.code },
    select: {
      code: true,
      minLevel: true,
      labelFr: true,
      labelBn: true,
      labelEn: true,
      labelAr: true,
    },
  });
  return {
    slug,
    code: info.code,
    label: row ? pickLabel(lang, row) : info.code,
    minLevel: row?.minLevel ?? info.minLevel,
  };
}

export interface PublicExamSummary extends PublicExamType {
  questionCount: number;
}

export async function getPublicExamSummaries(lang: Lang): Promise<PublicExamSummary[]> {
  return Promise.all(
    EXAM_SLUGS.map(async (slug) => {
      const info = EXAM_SLUG_INFO[slug];
      const [examType, questionCount] = await Promise.all([
        getPublicExamType(lang, slug),
        prisma.question.count({ where: examPoolWhere(info.code) }),
      ]);
      return { ...examType, questionCount };
    }),
  );
}

export interface PublicAnswerQuestion {
  id: string;
  sourceRef: string | null;
  text: Localized;
  explanation: Localized;
  correctAnswers: Localized[];
  updatedAt: Date;
}

export interface PublicAnswerSubmodule {
  code: string;
  label: string;
  order: number;
  questions: PublicAnswerQuestion[];
}

export interface PublicAnswerModule {
  code: string;
  label: string;
  color: string | null;
  order: number;
  submodules: PublicAnswerSubmodule[];
}

export interface PublicAnswers {
  modules: PublicAnswerModule[];
  total: number;
  updatedAt: Date | null;
}

export async function getPublicAnswers(lang: Lang, slug: ExamSlug): Promise<PublicAnswers> {
  const info = getExamSlugInfo(slug);
  if (!info) return { modules: [], total: 0, updatedAt: null };

  const rows = await prisma.question.findMany({
    where: examPoolWhere(info.code),
    orderBy: [{ sourceRef: "asc" }],
    select: {
      id: true,
      sourceRef: true,
      updatedAt: true,
      textFr: true,
      textBn: true,
      textEn: true,
      textAr: true,
      textPs: true,
      explanationFr: true,
      explanationBn: true,
      explanationEn: true,
      explanationAr: true,
      explanationPs: true,
      options: {
        where: { isCorrect: true },
        orderBy: { ord: "asc" },
        select: {
          id: true,
          textFr: true,
          textBn: true,
          textEn: true,
          textAr: true,
          textPs: true,
        },
      },
      submodules: {
        take: 1,
        select: {
          submodule: {
            select: {
              code: true,
              order: true,
              labelFr: true,
              labelBn: true,
              labelEn: true,
              labelAr: true,
              module: {
                select: {
                  code: true,
                  order: true,
                  color: true,
                  labelFr: true,
                  labelBn: true,
                  labelEn: true,
                  labelAr: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const moduleMap = new Map<
    string,
    {
      order: number;
      label: string;
      color: string | null;
      submodules: Map<
        string,
        { order: number; label: string; questions: PublicAnswerQuestion[] }
      >;
    }
  >();
  let latest: Date | null = null;
  let total = 0;

  for (const row of rows) {
    const link = row.submodules[0];
    if (!link) continue;
    const sub = link.submodule;
    const mod = sub.module;

    if (!latest || row.updatedAt > latest) latest = row.updatedAt;

    let moduleEntry = moduleMap.get(mod.code);
    if (!moduleEntry) {
      moduleEntry = {
        order: mod.order,
        label: pickLabel(lang, mod),
        color: mod.color ?? null,
        submodules: new Map(),
      };
      moduleMap.set(mod.code, moduleEntry);
    }

    let submoduleEntry = moduleEntry.submodules.get(sub.code);
    if (!submoduleEntry) {
      submoduleEntry = {
        order: sub.order,
        label: pickLabel(lang, sub),
        questions: [],
      };
      moduleEntry.submodules.set(sub.code, submoduleEntry);
    }

    submoduleEntry.questions.push({
      id: row.id,
      sourceRef: row.sourceRef,
      text: localized(lang, {
        fr: row.textFr,
        bn: row.textBn,
        en: row.textEn,
        ar: row.textAr,
        ps: row.textPs,
      }),
      explanation: localized(lang, {
        fr: row.explanationFr,
        bn: row.explanationBn,
        en: row.explanationEn,
        ar: row.explanationAr,
        ps: row.explanationPs,
      }),
      correctAnswers: row.options.map((option) =>
        localized(lang, {
          fr: option.textFr,
          bn: option.textBn,
          en: option.textEn,
          ar: option.textAr,
          ps: option.textPs,
        }),
      ),
      updatedAt: row.updatedAt,
    });
    total++;
  }

  const modules: PublicAnswerModule[] = [...moduleMap.entries()]
    .map(([code, mod]) => ({
      code,
      label: mod.label,
      color: mod.color,
      order: mod.order,
      submodules: [...mod.submodules.entries()]
        .map(([subCode, sub]) => ({
          code: subCode,
          label: sub.label,
          order: sub.order,
          questions: sub.questions,
        }))
        .sort((a, b) => a.order - b.order),
    }))
    .sort((a, b) => a.order - b.order);

  return { modules, total, updatedAt: latest };
}

export async function getLicenceStats() {
  const knowledgeCount = await prisma.question.count({
    where: {
      status: "PUBLISHED",
      kind: "KNOWLEDGE",
      sourceRef: { startsWith: "examen-civique-2026:" },
    },
  });
  return { knowledgeCount };
}

export async function getPublicQuizQuestions(
  lang: Lang,
  slug: ExamSlug,
  count = 20,
): Promise<PublicQuizQuestion[]> {
  const info = getExamSlugInfo(slug);
  if (!info) return [];

  const idRows = await prisma.question.findMany({
    where: examPoolWhere(info.code),
    select: { id: true },
  });
  const pickedIds = shuffle(idRows.map((row) => row.id)).slice(0, Math.max(0, count));
  if (pickedIds.length === 0) return [];

  const rows = await prisma.question.findMany({
    where: { id: { in: pickedIds } },
    select: {
      id: true,
      type: true,
      textFr: true,
      textBn: true,
      textEn: true,
      textAr: true,
      textPs: true,
      options: {
        orderBy: { ord: "asc" },
        select: {
          id: true,
          ord: true,
          textFr: true,
          textBn: true,
          textEn: true,
          textAr: true,
          textPs: true,
        },
      },
      media: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          kind: true,
          url: true,
          mimeType: true,
          altFr: true,
          altBn: true,
          altEn: true,
          altAr: true,
          altPs: true,
          textFr: true,
          textBn: true,
          textEn: true,
          textAr: true,
          textPs: true,
        },
      },
    },
  });

  const byId = new Map(rows.map((row) => [row.id, row]));
  const ordered = pickedIds
    .map((id) => byId.get(id))
    .filter((row): row is (typeof rows)[number] => Boolean(row));

  return ordered.map((row) => {
    const options = shuffle(row.options).map((option, index) => ({
      id: option.id,
      ord: index + 1,
      text: localized(lang, {
        fr: option.textFr,
        bn: option.textBn,
        en: option.textEn,
        ar: option.textAr,
        ps: option.textPs,
      }),
    }));

    const media: MediaAsset[] = row.media.flatMap((part) => {
      if (part.kind !== "TEXT" && !part.url) return [];
      const asset: MediaAsset = {
        id: part.id,
        kind: part.kind,
        url: part.url,
        mimeType: part.mimeType,
        alt: localized(lang, {
          fr: part.altFr,
          bn: part.altBn,
          en: part.altEn,
          ar: part.altAr,
          ps: part.altPs,
        }),
        text: localized(lang, {
          fr: part.textFr,
          bn: part.textBn,
          en: part.textEn,
          ar: part.textAr,
          ps: part.textPs,
        }),
      };
      return [asset];
    });

    return {
      id: row.id,
      type: row.type as QuestionType,
      text: localized(lang, {
        fr: row.textFr,
        bn: row.textBn,
        en: row.textEn,
        ar: row.textAr,
        ps: row.textPs,
      }),
      options,
      media,
    };
  });
}
