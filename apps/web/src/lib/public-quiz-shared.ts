import type { Lang, Localized, MediaAsset, QuestionType } from "@civic/core";

export interface PublicQuizOption {
  id: string;
  ord: number;
  text: Localized;
}

export interface PublicQuizQuestion {
  id: string;
  type: QuestionType;
  text: Localized;
  options: PublicQuizOption[];
  media: MediaAsset[];
}

export interface PublicQuizResultItem {
  correct: boolean;
  correctOptionIds: string[];
  explanation: Localized;
}

export interface PublicQuizScoreResponse {
  correct: number;
  total: number;
  results: Record<string, PublicQuizResultItem>;
}

/** Keep only French plus the requested locale so RSC payloads stay small. */
export function compactLocalized(lang: Lang, source: Localized): Localized {
  const out: Localized = { fr: source.fr ?? "" };
  if (lang !== "fr") {
    const value = source[lang];
    if (value && value.trim()) out[lang] = value;
  }
  return out;
}
