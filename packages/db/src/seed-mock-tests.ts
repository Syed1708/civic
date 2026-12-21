/**
 * Opt-in helper:
 *   tsx src/seed-mock-tests.ts [--official] [--count=3] [--dry-run]
 *
 * - Creates any missing ExamConfig with the official 40q / 45 min / 80% format.
 * - Fills empty mock-test catalogs with starter tests (default 3 per exam type).
 * - With --official: forces every config to the official format and regenerates any
 *   mock test whose question count no longer matches the config (in place, keeping its id).
 */
import { PrismaClient } from "@prisma/client";
import {
  EXAM_DURATION_SEC,
  EXAM_QUESTION_COUNT,
  PASS_RATIO,
  buildExam,
  isSituationSubmodule,
  scaleTemplate,
  type ExamQuestion,
  type ExamTemplateSlot,
} from "@civic/core";

const prisma = new PrismaClient();

const args = process.argv.slice(2);
const official = args.includes("--official");
const dryRun = args.includes("--dry-run");
const countArg = args.find((arg) => arg.startsWith("--count="));
const parsedCount = countArg ? Number(countArg.slice("--count=".length)) : 3;
const starterCount = Number.isInteger(parsedCount) && parsedCount > 0 ? Math.min(parsedCount, 50) : 3;

const OFFICIAL_CONFIG = {
  questionCount: EXAM_QUESTION_COUNT,
  durationSec: EXAM_DURATION_SEC,
  passRatio: PASS_RATIO,
  isActive: true,
};

interface QuestionPool {
  questions: ExamQuestion[];
  template: ExamTemplateSlot[];
}

async function loadPool(): Promise<QuestionPool> {
  const [rows, submodules] = await Promise.all([
    prisma.question.findMany({
      where: { status: "PUBLISHED" },
      include: {
        options: { orderBy: { ord: "asc" } },
        submodules: { include: { submodule: { include: { module: true } } } },
      },
    }),
    prisma.submodule.findMany({
      where: { examQuota: { gt: 0 } },
      include: { module: true },
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }, { id: "asc" }],
    }),
  ]);

  const questions: ExamQuestion[] = rows.map((row) => {
    const link = row.submodules
      .slice()
      .sort((a, b) => a.submodule.code.localeCompare(b.submodule.code))[0]?.submodule;
    return {
      id: row.id,
      kind: row.kind,
      type: row.type,
      moduleCode: link?.module.code ?? "",
      submoduleCode: link?.code ?? "",
      text: { fr: row.textFr, bn: row.textBn, en: row.textEn, ar: row.textAr, ps: row.textPs },
      explanation: {
        fr: row.explanationFr ?? "",
        bn: row.explanationBn,
        en: row.explanationEn,
        ar: row.explanationAr,
        ps: row.explanationPs,
      },
      options: row.options.map((option) => ({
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
      media: [],
    };
  });

  const template: ExamTemplateSlot[] = submodules.map((submodule) => ({
    moduleCode: submodule.module.code,
    submoduleCode: submodule.code,
    count: submodule.examQuota,
    ...(isSituationSubmodule(submodule.code) ? { kind: "SITUATION" as const } : {}),
  }));

  return { questions, template };
}

function setSignature(ids: string[]): string {
  return [...ids].sort().join("|");
}

function generateQuestionIds(
  pool: QuestionPool,
  questionCount: number,
  taken: Set<string>,
): string[] {
  if (pool.questions.length < questionCount) {
    throw new Error(
      `Not enough published questions (${pool.questions.length}) for a ${questionCount}-question test.`,
    );
  }

  const template = scaleTemplate(pool.template, questionCount);
  let last: string[] = [];

  for (let attempt = 0; attempt < 25; attempt++) {
    const exam = buildExam(pool.questions, {
      seed: Math.floor(Math.random() * 2 ** 31),
      length: questionCount,
      template,
    });
    if (exam.length < questionCount) {
      throw new Error(`Could only select ${exam.length} of ${questionCount} questions.`);
    }
    const ids = exam.map((question) => question.id);
    last = ids;
    const signature = setSignature(ids);
    if (!taken.has(signature)) {
      taken.add(signature);
      return ids;
    }
  }

  taken.add(setSignature(last));
  return last;
}

async function loadConfig(examTypeId: string) {
  return prisma.examConfig.findUnique({
    where: { examTypeId },
    include: {
      mockTests: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: { _count: { select: { questions: true } } },
      },
    },
  });
}

type ConfigWithTests = NonNullable<Awaited<ReturnType<typeof loadConfig>>>;

async function main() {
  const pool = await loadPool();
  const examTypes = await prisma.examType.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true, code: true, labelFr: true },
  });

  if (examTypes.length === 0) {
    throw new Error("No exam types found — run `npm run db:seed` first.");
  }

  console.log(
    `Starter mock tests: ${dryRun ? "dry run (no writes)" : "applying"}${official ? ", forcing official format" : ""}, ${starterCount} starter test(s) per empty catalog.`,
  );
  console.log(`Question pool: ${pool.questions.length} published question(s).`);

  for (const examType of examTypes) {
    console.log(`\n${examType.code} — ${examType.labelFr}`);
    let config = await loadConfig(examType.id);

    if (!config) {
      console.log(
        `  create config (${OFFICIAL_CONFIG.questionCount}q / ${Math.round(OFFICIAL_CONFIG.durationSec / 60)} min / ${Math.round(OFFICIAL_CONFIG.passRatio * 100)}%)`,
      );
      if (!dryRun) {
        await prisma.examConfig.create({
          data: { examTypeId: examType.id, ...OFFICIAL_CONFIG },
        });
        config = await loadConfig(examType.id);
      } else {
        config = {
          id: "dry-run",
          examTypeId: examType.id,
          ...OFFICIAL_CONFIG,
          createdAt: new Date(),
          updatedAt: new Date(),
          mockTests: [],
        };
      }
    }

    if (!config) continue;

    if (official) {
      const configChanged =
        config.questionCount !== OFFICIAL_CONFIG.questionCount ||
        config.durationSec !== OFFICIAL_CONFIG.durationSec ||
        Math.abs(config.passRatio - OFFICIAL_CONFIG.passRatio) > 1e-9 ||
        config.isActive !== OFFICIAL_CONFIG.isActive;

      if (configChanged) {
        console.log(
          `  set official config: ${config.questionCount}q/${Math.round(config.durationSec / 60)}min/${Math.round(config.passRatio * 100)}% → ${OFFICIAL_CONFIG.questionCount}q/${Math.round(OFFICIAL_CONFIG.durationSec / 60)}min/${Math.round(OFFICIAL_CONFIG.passRatio * 100)}%`,
        );
        if (!dryRun) {
          await prisma.examConfig.update({
            where: { id: config.id },
            data: OFFICIAL_CONFIG,
          });
          const refreshed = await loadConfig(examType.id);
          if (!refreshed) continue;
          config = refreshed;
        } else {
          config = { ...config, ...OFFICIAL_CONFIG };
        }
      }

      const mismatched = config.mockTests.filter(
        (mockTest) => mockTest._count.questions !== config.questionCount,
      );
      if (mismatched.length > 0) {
        const allTests = await prisma.mockTest.findMany({
          where: { examConfigId: config.id },
          select: { id: true, questions: { select: { questionId: true } } },
        });

        for (const test of mismatched) {
          console.log(
            `  regenerate Examen blanc #${test.order + 1}: ${test._count.questions} → ${config.questionCount} questions`,
          );
          if (dryRun) continue;

          const taken = new Set(
            allTests
              .filter((sibling) => sibling.id !== test.id)
              .map((sibling) => setSignature(sibling.questions.map((q) => q.questionId))),
          );
          const ids = generateQuestionIds(pool, config.questionCount, taken);
          await prisma.$transaction(async (tx) => {
            await tx.mockTestQuestion.deleteMany({ where: { mockTestId: test.id } });
            await tx.mockTestQuestion.createMany({
              data: ids.map((questionId, position) => ({
                mockTestId: test.id,
                questionId,
                position,
              })),
            });
          });
        }
      }
    }

    if (config.mockTests.length === 0) {
      console.log(
        `  generate ${starterCount} starter test(s) of ${config.questionCount} questions`,
      );
      if (!dryRun) {
        const taken = new Set<string>();
        let nextOrder = 0;
        await prisma.$transaction(
          async (tx) => {
            for (let index = 0; index < starterCount; index++) {
              const ids = generateQuestionIds(pool, config.questionCount, taken);
              await tx.mockTest.create({
                data: {
                  examConfigId: config.id,
                  order: nextOrder++,
                  isActive: true,
                  questions: {
                    create: ids.map((questionId, position) => ({
                      questionId,
                      position,
                    })),
                  },
                },
              });
            }
          },
          { timeout: 30000 },
        );
      }
    } else if (!official) {
      const mismatched = config.mockTests.filter(
        (mockTest) => mockTest._count.questions !== config.questionCount,
      );
      if (mismatched.length > 0) {
        console.log(
          `  ${mismatched.length} test(s) do not match the config's ${config.questionCount} questions — re-run with --official to regenerate them.`,
        );
      } else {
        console.log(`  catalog has ${config.mockTests.length} test(s) — skipped`);
      }
    } else {
      console.log(`  catalog has ${config.mockTests.length} test(s)`);
    }
  }

  console.log("\nDone.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
