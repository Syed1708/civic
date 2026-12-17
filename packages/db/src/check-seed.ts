import { isSituationSubmodule } from "@civic/core";
import { SUBMODULES } from "./seed-data/content";
import { QUESTIONS } from "./seed-data/questions";
import type { Tr } from "./seed-data/types";

const LANGS = ["fr", "bn", "en", "ar"] as const;
const submoduleByCode = new Map(SUBMODULES.map((submodule) => [submodule.code, submodule]));
const problems: string[] = [];
const warnings: string[] = [];
const seenRefs = new Set<string>();
const seenTextFr = new Set<string>();
const seenLegacyFr = new Set<string>();
const counts = new Map<string, number>();

function checkText(label: string, text: Tr) {
  for (const lang of LANGS) {
    if (!text[lang]?.trim()) problems.push(`${label}: missing ${lang} translation`);
  }
}

for (const question of QUESTIONS) {
  const label = question.sourceRef || "(missing sourceRef)";

  if (!question.sourceRef?.trim()) problems.push(`${label}: empty sourceRef`);
  else if (seenRefs.has(question.sourceRef)) problems.push(`${label}: duplicate sourceRef`);
  else seenRefs.add(question.sourceRef);

  const submodule = submoduleByCode.get(question.submodule);
  if (!submodule) {
    problems.push(`${label}: unknown submodule "${question.submodule}"`);
  } else {
    counts.set(question.submodule, (counts.get(question.submodule) ?? 0) + 1);
    const expectsSituation = isSituationSubmodule(question.submodule);
    if (expectsSituation !== (question.kind === "SITUATION")) {
      problems.push(`${label}: kind ${question.kind} does not match submodule "${question.submodule}"`);
    }
  }

  const textFr = question.text.fr.trim();
  if (!textFr) problems.push(`${label}: missing fr text`);
  else if (seenTextFr.has(textFr)) problems.push(`${label}: duplicate fr question text "${textFr}"`);
  else seenTextFr.add(textFr);

  if (question.legacyFr !== undefined) {
    if (!question.legacyFr.trim()) problems.push(`${label}: empty legacyFr`);
    else if (seenLegacyFr.has(question.legacyFr)) {
      problems.push(`${label}: duplicate legacyFr "${question.legacyFr}"`);
    } else seenLegacyFr.add(question.legacyFr);
  }

  checkText(`${label} text`, question.text);
  checkText(`${label} explanation`, question.explanation);

  if (question.options.length !== 4) {
    problems.push(`${label}: expected 4 options, got ${question.options.length}`);
  }
  const correct = question.options.filter((option) => option.correct).length;
  if (correct !== 1) problems.push(`${label}: expected exactly 1 correct option, got ${correct}`);

  const optionTexts = new Set<string>();
  question.options.forEach((option, index) => {
    checkText(`${label} option ${index + 1}`, option.text);
    const key = option.text.fr.trim();
    if (!key) problems.push(`${label} option ${index + 1}: missing fr text`);
    else if (optionTexts.has(key)) problems.push(`${label}: duplicate option text "${key}"`);
    else optionTexts.add(key);
  });
}

for (const submodule of SUBMODULES) {
  const count = counts.get(submodule.code) ?? 0;
  const recommended = Math.max(4, submodule.quota * 3);
  if (count < submodule.quota) {
    problems.push(`submodule "${submodule.code}": ${count} question(s), below exam quota ${submodule.quota}`);
  } else if (count < recommended) {
    warnings.push(`submodule "${submodule.code}": ${count} question(s), advisory minimum ${recommended}`);
  }
}

console.log(`Seed questions: ${QUESTIONS.length}`);
console.log("Per submodule:");
for (const submodule of SUBMODULES) {
  const count = counts.get(submodule.code) ?? 0;
  console.log(`  ${submodule.code.padEnd(26)} ${String(count).padStart(3)} (quota ${submodule.quota})`);
}

if (warnings.length > 0) {
  console.log(`\nAdvisory warnings (${warnings.length}):`);
  for (const warning of warnings) console.log(`  - ${warning}`);
}

if (problems.length > 0) {
  console.error(`\nFAIL — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log("\nRESULT: PASS — seed dataset is valid");
