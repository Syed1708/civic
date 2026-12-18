import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import type { ExamOption, ExamQuestion } from "@civic/core";
import { sanitizeRichHtml } from "@/lib/sanitize";

function pick(lang: Lang, row: Record<string, string | null>) {
  const value = row[lang] ?? null;
  return value && value.trim() ? value : (row.fr ?? "");
}

export function localizeModule(lang: Lang) {
  return (row: {
    labelFr: string;
    labelBn: string;
    labelEn: string;
    labelAr: string;
    descriptionFr: string | null;
    descriptionBn: string | null;
    descriptionEn: string | null;
    descriptionAr: string | null;
  }) => ({
    label: pick(lang, {
      fr: row.labelFr,
      bn: row.labelBn,
      en: row.labelEn,
      ar: row.labelAr,
      ps: null,
    }),
    description: pick(lang, {
      fr: row.descriptionFr,
      bn: row.descriptionBn,
      en: row.descriptionEn,
      ar: row.descriptionAr,
      ps: null,
    }),
  });
}

export async function getModulesWithCounts(lang: Lang) {
  const modules = await prisma.module.findMany({
    orderBy: { order: "asc" },
    include: {
      submodules: {
        orderBy: { order: "asc" },
        include: {
          _count: { select: { questions: { where: { question: { status: "PUBLISHED" } } } } },
        },
      },
    },
  });

  const localize = localizeModule(lang);

  return modules.map((mod) => ({
    id: mod.id,
    code: mod.code,
    icon: mod.icon,
    color: mod.color,
    isPremium: mod.isPremium,
    ...localize(mod),
    questionCount: mod.submodules.reduce((sum, sub) => sum + sub._count.questions, 0),
    submodules: mod.submodules.map((sub) => ({
      id: sub.id,
      code: sub.code,
      label: pick(lang, {
        fr: sub.labelFr,
        bn: sub.labelBn,
        en: sub.labelEn,
        ar: sub.labelAr,
        ps: null,
      }),
      questionCount: sub._count.questions,
      examQuota: sub.examQuota,
    })),
  }));
}

export async function getModuleByCode(code: string, lang: Lang) {
  const mod = await prisma.module.findUnique({
    where: { code },
    include: {
      submodules: {
        orderBy: { order: "asc" },
        include: {
          theory: { select: { status: true } },
          _count: { select: { questions: { where: { question: { status: "PUBLISHED" } } } } },
        },
      },
    },
  });

  if (!mod) return null;
  const localize = localizeModule(lang);

  return {
    id: mod.id,
    code: mod.code,
    icon: mod.icon,
    color: mod.color,
    isPremium: mod.isPremium,
    ...localize(mod),
    submodules: mod.submodules.map((sub) => ({
      id: sub.id,
      code: sub.code,
      label: pick(lang, {
        fr: sub.labelFr,
        bn: sub.labelBn,
        en: sub.labelEn,
        ar: sub.labelAr,
        ps: null,
      }),
      questionCount: sub._count.questions,
      examQuota: sub.examQuota,
      hasTheory: sub.theory?.status === "PUBLISHED",
    })),
  };
}

export async function getPublishedTheory(submoduleCode: string) {
  const row = await prisma.theory.findFirst({
    where: { status: "PUBLISHED", submodule: { code: submoduleCode } },
  });
  if (!row) return null;

  return {
    title: {
      fr: row.titleFr,
      bn: row.titleBn,
      en: row.titleEn,
      ar: row.titleAr,
      ps: row.titlePs,
    },
    body: {
      fr: sanitizeRichHtml(row.bodyFr),
      bn: row.bodyBn ? sanitizeRichHtml(row.bodyBn) : null,
      en: row.bodyEn ? sanitizeRichHtml(row.bodyEn) : null,
      ar: row.bodyAr ? sanitizeRichHtml(row.bodyAr) : null,
      ps: row.bodyPs ? sanitizeRichHtml(row.bodyPs) : null,
    },
    readingMinutes: row.readingMinutes,
  };
}

export async function getPublishedTheoryCatalog(lang: Lang) {
  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      submodules: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: {
          theory: {
            select: {
              status: true,
              titleFr: true,
              titleBn: true,
              titleEn: true,
              titleAr: true,
              titlePs: true,
              readingMinutes: true,
            },
          },
        },
      },
    },
  });

  const localize = localizeModule(lang);

  return modules.flatMap((mod) => {
    const entries = mod.submodules.flatMap((sub) => {
      const theory = sub.theory;
      if (!theory || theory.status !== "PUBLISHED") return [];

      const submoduleLabel = pick(lang, {
        fr: sub.labelFr,
        bn: sub.labelBn,
        en: sub.labelEn,
        ar: sub.labelAr,
        ps: null,
      });
      const title = pick(lang, {
        fr: theory.titleFr,
        bn: theory.titleBn,
        en: theory.titleEn,
        ar: theory.titleAr,
        ps: theory.titlePs,
      });

      return [
        {
          submoduleCode: sub.code,
          submoduleLabel,
          title: title || submoduleLabel,
          readingMinutes: theory.readingMinutes,
        },
      ];
    });

    if (entries.length === 0) return [];
    return [
      {
        id: mod.id,
        code: mod.code,
        icon: mod.icon,
        color: mod.color,
        isPremium: mod.isPremium,
        ...localize(mod),
        entries,
      },
    ];
  });
}

function randomizeOptions(options: ExamOption[]): ExamOption[] {
  const shuffled = [...options];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.map((option, index) => ({ ...option, ord: index + 1 }));
}

export function toExamQuestion(row: {
  id: string;
  kind: "KNOWLEDGE" | "SITUATION";
  type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
  points: number;
  textFr: string;
  textBn: string | null;
  textEn: string | null;
  textAr: string | null;
  textPs: string | null;
  explanationFr: string | null;
  explanationBn: string | null;
  explanationEn: string | null;
  explanationAr: string | null;
  explanationPs: string | null;
  options: {
    id: string;
    ord: number;
    isCorrect: boolean;
    textFr: string;
    textBn: string | null;
    textEn: string | null;
    textAr: string | null;
    textPs: string | null;
  }[];
  media: {
    id: string;
    kind: "TEXT" | "IMAGE" | "VIDEO" | "AUDIO";
    url: string | null;
    mimeType: string | null;
    textFr: string | null;
    textBn: string | null;
    textEn: string | null;
    textAr: string | null;
    textPs: string | null;
    altFr: string | null;
    altBn: string | null;
    altEn: string | null;
    altAr: string | null;
    altPs: string | null;
    position: number;
  }[];
  submodules: { submodule: { code: string; module: { code: string } } }[];
}): ExamQuestion {
  const sub = row.submodules
    .slice()
    .sort((a, b) => a.submodule.code.localeCompare(b.submodule.code))[0]?.submodule;
  return {
    id: row.id,
    kind: row.kind,
    type: row.type,
    points: row.points,
    moduleCode: sub?.module.code ?? "",
    submoduleCode: sub?.code ?? "",
    text: {
      fr: row.textFr,
      bn: row.textBn,
      en: row.textEn,
      ar: row.textAr,
      ps: row.textPs,
    },
    explanation: {
      fr: row.explanationFr ?? "",
      bn: row.explanationBn,
      en: row.explanationEn,
      ar: row.explanationAr,
      ps: row.explanationPs,
    },
    options: randomizeOptions(
      row.options
        .slice()
        .sort((a, b) => a.ord - b.ord)
        .map((opt) => ({
          id: opt.id,
          ord: opt.ord,
          isCorrect: opt.isCorrect,
          text: {
            fr: opt.textFr,
            bn: opt.textBn,
            en: opt.textEn,
            ar: opt.textAr,
            ps: opt.textPs,
          },
        })),
    ),
    media: row.media
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((media) => ({
        id: media.id,
        kind: media.kind,
        url: media.url,
        mimeType: media.mimeType,
        alt: {
          fr: media.altFr ?? "",
          bn: media.altBn,
          en: media.altEn,
          ar: media.altAr,
          ps: media.altPs,
        },
        text: {
          fr: media.textFr ?? "",
          bn: media.textBn,
          en: media.textEn,
          ar: media.textAr,
          ps: media.textPs,
        },
      })),
  };
}

const questionInclude = {
  options: true,
  media: { orderBy: { position: "asc" } },
  submodules: { include: { submodule: { include: { module: true } } } },
} as const;

export async function getAllPublishedQuestions(): Promise<ExamQuestion[]> {
  const rows = await prisma.question.findMany({
    where: { status: "PUBLISHED" },
    include: questionInclude,
  });
  return rows.map(toExamQuestion);
}

export async function getQuestionsForSubmodule(submoduleCode: string): Promise<ExamQuestion[]> {
  const rows = await prisma.question.findMany({
    where: {
      status: "PUBLISHED",
      submodules: { some: { submodule: { code: submoduleCode } } },
    },
    include: questionInclude,
  });
  return rows.map(toExamQuestion);
}

export async function getQuestionsForModule(moduleCode: string): Promise<ExamQuestion[]> {
  const rows = await prisma.question.findMany({
    where: {
      status: "PUBLISHED",
      submodules: { some: { submodule: { module: { code: moduleCode } } } },
    },
    include: questionInclude,
  });
  return rows.map(toExamQuestion);
}

export async function getMockTestQuestions(mockTestId: string): Promise<ExamQuestion[]> {
  const rows = await prisma.mockTestQuestion.findMany({
    where: { mockTestId, question: { status: "PUBLISHED" } },
    orderBy: { position: "asc" },
    include: { question: { include: questionInclude } },
  });
  return rows.map((row) => toExamQuestion(row.question));
}

export async function getLandingCounts() {
  const [questions, modules] = await Promise.all([
    prisma.question.count({ where: { status: "PUBLISHED" } }),
    prisma.module.count(),
  ]);
  return { questions, modules };
}
