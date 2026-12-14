import { PrismaClient } from "@prisma/client";
import { buildExam, EXAM_TEMPLATE, PASS_RATIO } from "@civic/core";

const prisma = new PrismaClient();

async function main() {
const rows = await prisma.question.findMany({
  where: { status: "PUBLISHED" },
  include: {
    options: true,
    submodules: { include: { submodule: { include: { module: true } } } },
  },
});

const questions = rows.map((row) => {
  const sub = row.submodules[0]?.submodule;
  return {
    id: row.id,
    kind: row.kind,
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
    options: row.options.map((o) => ({
      id: o.id,
      ord: o.ord,
      isCorrect: o.isCorrect,
      text: { fr: o.textFr, bn: o.textBn, en: o.textEn, ar: o.textAr, ps: o.textPs },
    })),
  };
});

console.log(`Published questions in DB: ${questions.length}`);

let minLen = Infinity;
let maxLen = 0;
let badDistribution = 0;

for (let seed = 1; seed <= 200; seed++) {
  const exam = buildExam(questions, { seed });
  minLen = Math.min(minLen, exam.length);
  maxLen = Math.max(maxLen, exam.length);

  if (exam.length !== 40) badDistribution++;
  if (new Set(exam.map((q) => q.id)).size !== exam.length) badDistribution++;

  for (const slot of EXAM_TEMPLATE) {
    const n = exam.filter((q) => q.submoduleCode === slot.submoduleCode).length;
    if (n !== slot.count) badDistribution++;
  }
}

console.log(`Exam length over 200 seeds: min=${minLen} max=${maxLen}`);
console.log(`Distribution violations: ${badDistribution}`);

const sample = buildExam(questions, { seed: 2026 });
const perModule = sample.reduce((acc, q) => {
  acc[q.moduleCode] = (acc[q.moduleCode] ?? 0) + 1;
  return acc;
}, {});
console.log(`Sample module split: ${JSON.stringify(perModule)}`);

const allCorrect = Object.fromEntries(
  sample.map((q) => [q.id, q.options.find((o) => o.isCorrect)?.id ?? null]),
);
const score = Object.values(allCorrect).filter(Boolean).length;
console.log(`Sample exam keys resolve for scoring: ${score}/40, pass ratio ${PASS_RATIO}`);

// Translation coverage
const coverage = { bn: 0, en: 0, ar: 0, ps: 0 };
for (const q of questions) {
  for (const lang of ["bn", "en", "ar", "ps"]) {
    if (q.text[lang] && q.text[lang].trim()) coverage[lang]++;
  }
}
console.log(`Translation coverage of question text: ${JSON.stringify(coverage)} / ${questions.length}`);

const ok = minLen === 40 && maxLen === 40 && badDistribution === 0;
console.log(ok ? "\nRESULT: PASS — every seed produces a valid 40-question exam" : "\nRESULT: FAIL");
if (!ok) process.exitCode = 1;

await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  process.exitCode = 1;
  await prisma.$disconnect();
});
