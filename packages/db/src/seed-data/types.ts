export type Tr = { fr: string; bn: string; en: string; ar: string; ps?: string };

export type Quad = [fr: string, bn: string, en: string, ar: string];

export interface SeedOption {
  text: Tr;
  correct?: boolean;
}

export interface SeedQuestionBase {
  kind: "KNOWLEDGE" | "SITUATION";
  submodule: string;
  text: Tr;
  explanation: Tr;
  options: SeedOption[];
}

export interface SeedQuestion extends SeedQuestionBase {
  sourceRef: string;
  legacyFr?: string;
}
