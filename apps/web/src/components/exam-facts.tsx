import type { Lang } from "@civic/core";
import {
  EXAM_DURATION_SEC,
  EXAM_QUESTION_COUNT,
  EXAM_TEMPLATE,
  PASS_RATIO,
} from "@civic/core";
import { BookOpen, Clock, Layers, Lightbulb, ListChecks, Target } from "lucide-react";
import { getT } from "@/lib/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";

export function ExamFacts({ lang, full = false }: { lang: Lang; full?: boolean }) {
  const t = getT(lang);
  const num = new Intl.NumberFormat(INTL_LOCALES[lang]);

  const durationMinutes = Math.round(EXAM_DURATION_SEC / 60);
  const passCount = Math.ceil(EXAM_QUESTION_COUNT * PASS_RATIO);
  const passPercent = Math.round(PASS_RATIO * 100);
  const knowledgeCount = EXAM_TEMPLATE.filter((slot) => slot.kind !== "SITUATION").reduce(
    (sum, slot) => sum + slot.count,
    0,
  );
  const situationCount = EXAM_TEMPLATE.filter((slot) => slot.kind === "SITUATION").reduce(
    (sum, slot) => sum + slot.count,
    0,
  );
  const themeCount = new Set(EXAM_TEMPLATE.map((slot) => slot.moduleCode)).size;

  const core = [
    {
      icon: ListChecks,
      label: t("guide.factQuestions"),
      value: num.format(EXAM_QUESTION_COUNT),
    },
    {
      icon: Clock,
      label: t("guide.factDuration"),
      value: `${num.format(durationMinutes)} ${t("common.minutes")}`,
    },
    {
      icon: Target,
      label: t("guide.factPass"),
      value: `${num.format(passCount)} / ${num.format(EXAM_QUESTION_COUNT)} (${num.format(passPercent)} %)`,
    },
  ];

  const extra = [
    {
      icon: BookOpen,
      label: t("guide.factKnowledge"),
      value: num.format(knowledgeCount),
    },
    {
      icon: Lightbulb,
      label: t("guide.factSituations"),
      value: num.format(situationCount),
    },
    {
      icon: Layers,
      label: t("guide.factThemes"),
      value: num.format(themeCount),
    },
  ];

  const items = full ? [...core, ...extra] : core;

  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="card flex items-center gap-3 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                {item.label}
              </dt>
              <dd className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-ink">
                {item.value}
              </dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}
