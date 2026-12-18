/**
 * Seed modules, submodules, exam types and the question bank.
 * Every question carries FR + BN + EN + AR (PS optional).
 */

import { PrismaClient, type Prisma } from "@prisma/client";
import { EXAM_TYPES, MODULES, SUBMODULES, THEORIES } from "./seed-data/content";
import { QUESTIONS } from "./seed-data/questions";
import type { SeedQuestion } from "./seed-data/types";

const prisma = new PrismaClient();

type ExistingQuestion = Prisma.QuestionGetPayload<{
  include: { options: true; submodules: true };
}>;

function questionData(q: SeedQuestion) {
  return {
    kind: q.kind,
    type: "SINGLE_CHOICE" as const,
    textFr: q.text.fr,
    textBn: q.text.bn,
    textEn: q.text.en,
    textAr: q.text.ar,
    textPs: q.text.ps ?? null,
    explanationFr: q.explanation.fr,
    explanationBn: q.explanation.bn,
    explanationEn: q.explanation.en,
    explanationAr: q.explanation.ar,
    explanationPs: q.explanation.ps ?? null,
  };
}

function optionData(q: SeedQuestion) {
  return q.options.map((option, index) => ({
    ord: index + 1,
    isCorrect: Boolean(option.correct),
    textFr: option.text.fr,
    textBn: option.text.bn,
    textEn: option.text.en,
    textAr: option.text.ar,
    textPs: option.text.ps ?? null,
  }));
}

async function findQuestion(q: SeedQuestion): Promise<ExistingQuestion | null> {
  const include = {
    options: { orderBy: { ord: "asc" as const } },
    submodules: true,
  } satisfies Prisma.QuestionInclude;

  if (q.legacyFr) {
    const legacy = await prisma.question.findFirst({
      where: {
        textFr: q.legacyFr,
        OR: [{ sourceRef: null }, { sourceRef: { startsWith: "legacy:starter:" } }],
      },
      include,
    });
    if (legacy) return legacy;
  }

  return prisma.question.findFirst({
    where: { sourceRef: q.sourceRef },
    include,
  });
}

function sameQuestion(existing: ExistingQuestion, q: SeedQuestion, submoduleId: string): boolean {
  const data = questionData(q);
  const options = optionData(q);

  if (
    existing.kind !== data.kind ||
    existing.type !== data.type ||
    existing.sourceRef !== q.sourceRef ||
    existing.textFr !== data.textFr ||
    existing.textBn !== data.textBn ||
    existing.textEn !== data.textEn ||
    existing.textAr !== data.textAr ||
    existing.textPs !== data.textPs ||
    existing.explanationFr !== data.explanationFr ||
    existing.explanationBn !== data.explanationBn ||
    existing.explanationEn !== data.explanationEn ||
    existing.explanationAr !== data.explanationAr ||
    existing.explanationPs !== data.explanationPs
  ) {
    return false;
  }

  if (
    existing.submodules.length !== 1 ||
    existing.submodules[0].submoduleId !== submoduleId ||
    existing.options.length !== options.length
  ) {
    return false;
  }

  return options.every((option, index) => {
    const current = existing.options[index];
    return (
      current.ord === option.ord &&
      current.isCorrect === option.isCorrect &&
      current.textFr === option.textFr &&
      current.textBn === option.textBn &&
      current.textEn === option.textEn &&
      current.textAr === option.textAr &&
      current.textPs === option.textPs
    );
  });
}

async function createQuestion(q: SeedQuestion, submoduleId: string) {
  await prisma.question.create({
    data: {
      ...questionData(q),
      sourceRef: q.sourceRef,
      status: "PUBLISHED",
      isPublic: true,
      submodules: { create: [{ submoduleId }] },
      options: { create: optionData(q) },
    },
  });
}

async function updateQuestion(existing: ExistingQuestion, q: SeedQuestion, submoduleId: string) {
  const data = questionData(q);
  const options = optionData(q);

  await prisma.$transaction(async (tx) => {
    await tx.question.update({
      where: { id: existing.id },
      data: { ...data, sourceRef: q.sourceRef },
    });

    if (existing.options.length === options.length) {
      for (let index = 0; index < options.length; index++) {
        await tx.option.update({
          where: { id: existing.options[index].id },
          data: options[index],
        });
      }
    } else {
      await tx.option.deleteMany({ where: { questionId: existing.id } });
      await tx.option.createMany({
        data: options.map((option) => ({ ...option, questionId: existing.id })),
      });
    }

    if (existing.submodules.length !== 1 || existing.submodules[0].submoduleId !== submoduleId) {
      await tx.questionSubmodule.deleteMany({ where: { questionId: existing.id } });
      await tx.questionSubmodule.create({
        data: { questionId: existing.id, submoduleId },
      });
    }
  });
}

async function main() {
  console.log("Seeding modules…");

  const moduleIdByCode = new Map<string, string>();
  for (const m of MODULES) {
    const mod = await prisma.module.upsert({
      where: { code: m.code },
      update: {},
      create: {
        code: m.code,
        order: m.order,
        icon: m.icon,
        color: m.color,
        isPremium: m.isPremium,
        labelFr: m.label.fr,
        labelBn: m.label.bn,
        labelEn: m.label.en,
        labelAr: m.label.ar,
        descriptionFr: m.description.fr,
        descriptionBn: m.description.bn,
        descriptionEn: m.description.en,
        descriptionAr: m.description.ar,
      },
    });
    moduleIdByCode.set(m.code, mod.id);
  }

  const submoduleIdByCode = new Map<string, string>();
  for (const s of SUBMODULES) {
    const sub = await prisma.submodule.upsert({
      where: { code: s.code },
      update: {},
      create: {
        code: s.code,
        moduleId: moduleIdByCode.get(s.module)!,
        order: s.order,
        examQuota: s.quota,
        labelFr: s.label.fr,
        labelBn: s.label.bn,
        labelEn: s.label.en,
        labelAr: s.label.ar,
      },
    });
    submoduleIdByCode.set(s.code, sub.id);
  }

  console.log(`Seeding ${THEORIES.length} theory sheets…`);
  let theoriesCreated = 0;
  for (const item of THEORIES) {
    const submoduleId = submoduleIdByCode.get(item.submodule);
    if (!submoduleId) {
      console.warn(`Unknown submodule ${item.submodule}, skipping theory`);
      continue;
    }
    const existing = await prisma.theory.findUnique({ where: { submoduleId } });
    if (existing) continue;
    await prisma.theory.create({
      data: {
        submoduleId,
        status: "PUBLISHED",
        titleFr: item.title,
        bodyFr: item.body.trim(),
        readingMinutes: item.readingMinutes,
      },
    });
    theoriesCreated++;
  }
  console.log(`  ${theoriesCreated} theory sheet(s) created.`);

  console.log("Seeding exam types…");
  for (const et of EXAM_TYPES) {
    const created = await prisma.examType.upsert({
      where: { code: et.code },
      update: {},
      create: {
        code: et.code,
        minLevel: et.minLevel,
        order: et.order,
        labelFr: et.label.fr,
        labelBn: et.label.bn,
        labelEn: et.label.en,
        labelAr: et.label.ar,
      },
    });

    await prisma.examConfig.upsert({
      where: { examTypeId: created.id },
      update: {},
      create: {
        examTypeId: created.id,
        questionCount: et.questionCount,
        durationSec: et.durationSec,
        passRatio: 0.8,
        isActive: true,
      },
    });

    for (const mod of MODULES) {
      await prisma.moduleExamType.upsert({
        where: {
          moduleId_examTypeId: {
            moduleId: moduleIdByCode.get(mod.code)!,
            examTypeId: created.id,
          },
        },
        update: {},
        create: { moduleId: moduleIdByCode.get(mod.code)!, examTypeId: created.id },
      });
    }
  }

  console.log(`Seeding ${QUESTIONS.length} questions…`);
  let created = 0;
  let updated = 0;
  let unchanged = 0;
  let skipped = 0;

  for (const q of QUESTIONS) {
    const submoduleId = submoduleIdByCode.get(q.submodule);
    if (!submoduleId) {
      console.warn(`Unknown submodule ${q.submodule}, skipping ${q.sourceRef}`);
      skipped++;
      continue;
    }

    const existing = await findQuestion(q);
    if (!existing) {
      await createQuestion(q, submoduleId);
      created++;
      continue;
    }

    if (sameQuestion(existing, q, submoduleId)) {
      unchanged++;
      continue;
    }

    await updateQuestion(existing, q, submoduleId);
    updated++;
  }

  const total = await prisma.question.count();
  console.log(
    `Done. ${created} created, ${updated} updated, ${unchanged} unchanged, ${skipped} skipped, ${total} total.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
