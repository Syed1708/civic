import type { SeedQuestion } from "../types";
import { DROITS_SITUATION_QUESTIONS } from "./droits-situations";
import { DROITS_QUESTIONS } from "./droits";
import { HISTOIRE_QUESTIONS } from "./histoire";
import { INSTITUTIONS_QUESTIONS } from "./institutions";
import { LEGACY_QUESTIONS } from "./legacy";
import { VALEURS_SITUATION_QUESTIONS } from "./valeurs-situations";
import { VALEURS_QUESTIONS } from "./valeurs";
import { VIVRE_QUESTIONS } from "./vivre";

const newQuestions: SeedQuestion[] = [
  ...VALEURS_QUESTIONS,
  ...VALEURS_SITUATION_QUESTIONS,
  ...INSTITUTIONS_QUESTIONS,
  ...DROITS_QUESTIONS,
  ...DROITS_SITUATION_QUESTIONS,
  ...HISTOIRE_QUESTIONS,
  ...VIVRE_QUESTIONS,
];

const mergedLegacyTexts = new Set(
  newQuestions.map((question) => question.legacyFr).filter((text): text is string => Boolean(text)),
);

const legacyQuestions: SeedQuestion[] = LEGACY_QUESTIONS.map((question, index) => ({
  ...question,
  sourceRef: `legacy:starter:${String(index + 1).padStart(2, "0")}`,
  legacyFr: question.text.fr,
})).filter((question) => !mergedLegacyTexts.has(question.text.fr));

export const QUESTIONS: SeedQuestion[] = [...legacyQuestions, ...newQuestions];
