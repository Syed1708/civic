export type Lang = "fr" | "bn" | "en" | "ar" | "ps";

export const LANGS: readonly Lang[] = ["fr", "bn", "en", "ar", "ps"] as const;
export const TRANSLATION_LANGS: readonly Lang[] = ["bn", "en", "ar", "ps"] as const;

export interface Localized {
  fr: string;
  bn?: string | null;
  en?: string | null;
  ar?: string | null;
  ps?: string | null;
}

export type QuestionKind = "KNOWLEDGE" | "SITUATION";

export interface ExamOption {
  id: string;
  ord: number;
  isCorrect: boolean;
  text: Localized;
}

export interface ExamQuestion {
  id: string;
  kind: QuestionKind;
  moduleCode: string;
  submoduleCode: string;
  text: Localized;
  explanation: Localized;
  options: ExamOption[];
}

export interface LanguageSettings {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
}

export interface ExamResult {
  correct: number;
  total: number;
  passed: boolean;
  byModule: Record<string, { correct: number; total: number }>;
  bySubmodule: Record<string, { correct: number; total: number }>;
  answers: { questionId: string; optionId: string | null; isCorrect: boolean }[];
}

export interface ProgressState {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewAt: Date | null;
}
