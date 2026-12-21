import "server-only";
import { prisma, type Prisma } from "@civic/db";
import type { Lang, Localized, QuestionKind, QuestionType } from "@civic/core";
import { getExamSlugInfo, type ExamSlug } from "@/lib/seo-locales";
import { examPoolWhere } from "@/lib/public-content";

const LANGS: readonly Lang[] = ["fr", "bn", "en", "ar", "ps"];

export interface ExportOption {
  ord: number;
  isCorrect: boolean;
  text: Localized;
}

export interface ExportQuestion {
  id: string;
  sourceRef: string | null;
  kind: QuestionKind;
  type: QuestionType;
  points: number;
  moduleCode: string;
  moduleOrder: number;
  module: Localized;
  submoduleCode: string;
  submoduleOrder: number;
  submodule: Localized;
  text: Localized;
  explanation: Localized;
  options: ExportOption[];
  updatedAt: Date;
}

export type ExportFormat = "json" | "csv" | "moodle";

export function isExportFormat(value: unknown): value is ExportFormat {
  return value === "json" || value === "csv" || value === "moodle";
}

function labels(row: {
  labelFr: string;
  labelBn: string;
  labelEn: string;
  labelAr: string;
}): Localized {
  return { fr: row.labelFr, bn: row.labelBn, en: row.labelEn, ar: row.labelAr, ps: null };
}

type ExportRow = Prisma.QuestionGetPayload<{
  include: {
    options: true;
    submodules: { include: { submodule: { include: { module: true } } } };
  };
}>;

function toExportQuestion(row: ExportRow): ExportQuestion | null {
  const sub = row.submodules[0]?.submodule;
  if (!sub) return null;
  const mod = sub.module;
  return {
    id: row.id,
    sourceRef: row.sourceRef,
    kind: row.kind,
    type: row.type,
    points: row.points ?? 1,
    moduleCode: mod.code,
    moduleOrder: mod.order,
    module: labels(mod),
    submoduleCode: sub.code,
    submoduleOrder: sub.order,
    submodule: labels(sub),
    text: {
      fr: row.textFr,
      bn: row.textBn,
      en: row.textEn,
      ar: row.textAr,
      ps: row.textPs,
    },
    explanation: {
      fr: row.explanationFr ?? "",
      bn: row.explanationBn,
      en: row.explanationEn,
      ar: row.explanationAr,
      ps: row.explanationPs,
    },
    options: row.options.map((option) => ({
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
    updatedAt: row.updatedAt,
  };
}

function pickSample(all: ExportQuestion[]): ExportQuestion[] {
  const ordered = [...all].sort(
    (a, b) =>
      a.moduleOrder - b.moduleOrder ||
      a.submoduleOrder - b.submoduleOrder ||
      (a.sourceRef ?? "").localeCompare(b.sourceRef ?? ""),
  );
  const selected: ExportQuestion[] = [];
  const seen = new Set<string>();

  for (const code of ["CSP", "CR", "NAT"] as const) {
    const prefix = `examen-civique-2026:${code}:`;
    const byModule = new Map<string, ExportQuestion>();
    for (const question of ordered) {
      if (!question.sourceRef?.startsWith(prefix)) continue;
      if (!byModule.has(question.moduleCode)) byModule.set(question.moduleCode, question);
    }
    for (const question of byModule.values()) {
      if (seen.has(question.id)) continue;
      seen.add(question.id);
      selected.push(question);
    }
  }

  return selected.slice(0, 15);
}

export async function loadExportQuestions(
  options: { exam?: ExamSlug; sample?: boolean } = {},
): Promise<ExportQuestion[]> {
  let where: Prisma.QuestionWhereInput = { status: "PUBLISHED" };
  if (options.exam) {
    const info = getExamSlugInfo(options.exam);
    if (!info) return [];
    where = examPoolWhere(info.code);
  }

  const rows = await prisma.question.findMany({
    where,
    orderBy: [{ sourceRef: "asc" }, { id: "asc" }],
    include: {
      options: { orderBy: { ord: "asc" } },
      submodules: {
        take: 1,
        include: { submodule: { include: { module: true } } },
      },
    },
  });
  const mapped = rows
    .map(toExportQuestion)
    .filter((question): question is ExportQuestion => Boolean(question));

  return options.sample ? pickSample(mapped) : mapped;
}

function exportJsonItem(question: ExportQuestion) {
  return {
    id: question.sourceRef ?? question.id,
    sourceRef: question.sourceRef,
    kind: question.kind,
    type: question.type,
    points: question.points,
    moduleCode: question.moduleCode,
    submoduleCode: question.submoduleCode,
    module: question.module,
    submodule: question.submodule,
    question: question.text,
    explanation: question.explanation,
    options: question.options.map((option) => ({
      ord: option.ord,
      correct: option.isCorrect,
      text: option.text,
    })),
    updatedAt: question.updatedAt.toISOString(),
  };
}

export function exportJson(questions: ExportQuestion[]): string {
  return JSON.stringify(questions.map(exportJsonItem), null, 2);
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportCsv(questions: ExportQuestion[]): string {
  const maxOptions = questions.reduce((max, question) => Math.max(max, question.options.length), 0);
  const baseHeader = [
    "id",
    "source_ref",
    "kind",
    "type",
    "points",
    "module_code",
    "submodule_code",
    "module_fr",
    "module_bn",
    "module_en",
    "module_ar",
    "submodule_fr",
    "submodule_bn",
    "submodule_en",
    "submodule_ar",
    "question_fr",
    "question_bn",
    "question_en",
    "question_ar",
    "question_ps",
    "explanation_fr",
    "explanation_bn",
    "explanation_en",
    "explanation_ar",
    "explanation_ps",
  ];
  const optionHeader = Array.from({ length: maxOptions }, (_, index) =>
    LANGS.map((lang) => `option_${index + 1}_${lang}`),
  ).flat();
  const lines = [[...baseHeader, ...optionHeader, "correct_options", "updated_at"].join(",")];

  for (const question of questions) {
    const optionCells: string[] = [];
    for (let index = 0; index < maxOptions; index++) {
      const option = question.options[index];
      for (const lang of LANGS) optionCells.push(option ? option.text[lang] ?? "" : "");
    }
    const correctOptions = question.options
      .map((option, index) => (option.isCorrect ? index + 1 : null))
      .filter((value): value is number => value !== null)
      .join(",");
    const row = [
      question.sourceRef ?? question.id,
      question.sourceRef ?? "",
      question.kind,
      question.type,
      question.points,
      question.moduleCode,
      question.submoduleCode,
      question.module.fr ?? "",
      question.module.bn ?? "",
      question.module.en ?? "",
      question.module.ar ?? "",
      question.submodule.fr ?? "",
      question.submodule.bn ?? "",
      question.submodule.en ?? "",
      question.submodule.ar ?? "",
      question.text.fr ?? "",
      question.text.bn ?? "",
      question.text.en ?? "",
      question.text.ar ?? "",
      question.text.ps ?? "",
      question.explanation.fr ?? "",
      question.explanation.bn ?? "",
      question.explanation.en ?? "",
      question.explanation.ar ?? "",
      question.explanation.ps ?? "",
      ...optionCells,
      correctOptions,
      question.updatedAt.toISOString(),
    ];
    lines.push(row.map(csvCell).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function htmlText(text: Localized): string {
  const parts: string[] = [];
  for (const lang of LANGS) {
    const value = text[lang];
    if (!value || !value.trim()) continue;
    parts.push(`<p lang="${lang}">${escapeXml(value).replace(/\r?\n/g, "<br/>")}</p>`);
  }
  return parts.join("");
}

export function exportMoodleXml(questions: ExportQuestion[]): string {
  const out: string[] = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push("<quiz>");
  out.push('  <question type="category">');
  out.push("    <category><text>$course$/Civic</text></category>");
  out.push('    <info format="html"><text></text></info>');
  out.push("    <idnumber></idnumber>");
  out.push("  </question>");

  for (const question of questions) {
    const single = question.type === "SINGLE_CHOICE";
    const correctCount = Math.max(
      1,
      question.options.filter((option) => option.isCorrect).length,
    );
    const correctFraction = single
      ? "100"
      : String(Math.round((100 / correctCount) * 1000000) / 1000000);

    out.push('  <question type="multichoice">');
    out.push(`    <name><text>${escapeXml(question.sourceRef ?? question.id)}</text></name>`);
    out.push(
      `    <questiontext format="html"><text>${cdata(htmlText(question.text))}</text></questiontext>`,
    );
    out.push(
      `    <generalfeedback format="html"><text>${cdata(htmlText(question.explanation))}</text></generalfeedback>`,
    );
    out.push("    <defaultgrade>1.0000000</defaultgrade>");
    out.push("    <penalty>0.3333333</penalty>");
    out.push("    <hidden>0</hidden>");
    out.push(`    <single>${single ? "true" : "false"}</single>`);
    out.push("    <shuffleanswers>true</shuffleanswers>");
    out.push("    <answernumbering>abc</answernumbering>");
    out.push('    <correctfeedback format="html"><text>Correct.</text></correctfeedback>');
    out.push(
      '    <partiallycorrectfeedback format="html"><text>Partially correct.</text></partiallycorrectfeedback>',
    );
    out.push('    <incorrectfeedback format="html"><text>Incorrect.</text></incorrectfeedback>');
    for (const option of question.options) {
      const fraction = option.isCorrect ? correctFraction : "0";
      out.push(`    <answer fraction="${fraction}" format="html">`);
      out.push(`      <text>${cdata(htmlText(option.text))}</text>`);
      out.push('      <feedback format="html"><text></text></feedback>');
      out.push("    </answer>");
    }
    out.push("  </question>");
  }

  out.push("</quiz>");
  return `${out.join("\n")}\n`;
}

export function renderExport(format: ExportFormat, questions: ExportQuestion[]) {
  if (format === "csv") {
    return {
      body: exportCsv(questions),
      contentType: "text/csv; charset=utf-8",
      extension: "csv",
    };
  }
  if (format === "moodle") {
    return {
      body: exportMoodleXml(questions),
      contentType: "application/xml; charset=utf-8",
      extension: "xml",
    };
  }
  return {
    body: exportJson(questions),
    contentType: "application/json; charset=utf-8",
    extension: "json",
  };
}
