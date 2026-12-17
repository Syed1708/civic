import type { Quad, SeedOption, SeedQuestion, Tr } from "./types";

function toTr([fr, bn, en, ar]: Quad): Tr {
  return { fr, bn, en, ar };
}

function build(
  kind: "KNOWLEDGE" | "SITUATION",
  sourceRef: string,
  submodule: string,
  text: Quad,
  explanation: Quad,
  options: Quad[],
  correctIndex: number,
  legacyFr?: string,
): SeedQuestion {
  const mappedOptions: SeedOption[] = options.map((option, index) => ({
    text: toTr(option),
    correct: index === correctIndex,
  }));
  return {
    sourceRef,
    kind,
    submodule,
    text: toTr(text),
    explanation: toTr(explanation),
    options: mappedOptions,
    ...(legacyFr ? { legacyFr } : {}),
  };
}

export function k(
  sourceRef: string,
  submodule: string,
  text: Quad,
  explanation: Quad,
  options: Quad[],
  correctIndex: number,
  legacyFr?: string,
): SeedQuestion {
  return build("KNOWLEDGE", sourceRef, submodule, text, explanation, options, correctIndex, legacyFr);
}

export function s(
  sourceRef: string,
  submodule: string,
  text: Quad,
  explanation: Quad,
  options: Quad[],
  correctIndex: number,
  legacyFr?: string,
): SeedQuestion {
  return build("SITUATION", sourceRef, submodule, text, explanation, options, correctIndex, legacyFr);
}
