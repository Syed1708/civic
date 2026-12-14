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

export type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE";

export type MediaKind = "TEXT" | "IMAGE" | "VIDEO" | "AUDIO";

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  url?: string | null;
  mimeType?: string | null;
  alt: Localized;
  text?: Localized;
}

export interface ExamOption {
  id: string;
  ord: number;
  isCorrect: boolean;
  text: Localized;
}

export interface ExamQuestion {
  id: string;
  kind: QuestionKind;
  type: QuestionType;
  moduleCode: string;
  submoduleCode: string;
  text: Localized;
  explanation: Localized;
  options: ExamOption[];
  media: MediaAsset[];
  points?: number;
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
  earned: number;
  points: number;
  passed: boolean;
  byModule: Record<string, { correct: number; total: number; earned: number; points: number }>;
  bySubmodule: Record<string, { correct: number; total: number; earned: number; points: number }>;
  answers: {
    questionId: string;
    optionIds: string[];
    isCorrect: boolean;
    points: number;
    weight: number;
  }[];
}

export interface ProgressState {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewAt: Date | null;
}
