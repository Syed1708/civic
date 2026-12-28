import Link from "next/link";
import {
  AlignLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileQuestion,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Music,
  Plus,
  Search,
  Video as VideoIcon,
} from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { PageHeader } from "@/components/page-header";
import { cn, formatPoints } from "@/lib/utils";
import type { TranslationKey } from "@civic/i18n";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.questions") };
}

const PAGE_SIZE = 40;

const STATUS = {
  PUBLISHED: { dot: "bg-ok-500", labelKey: "status.published" },
  REVIEW: { dot: "bg-brand-400", labelKey: "status.review" },
  DRAFT: { dot: "bg-line-strong", labelKey: "status.draft" },
  RETIRED: { dot: "bg-muted/60", labelKey: "status.retired" },
} as const;

const MEDIA_KEYS: Record<string, TranslationKey> = {
  IMAGE: "media.image",
  AUDIO: "media.audio",
  VIDEO: "media.video",
  TEXT: "media.text",
};

function mediaLabel(
  kind: string | undefined,
  t: (key: TranslationKey) => string,
): string {
  return t(MEDIA_KEYS[kind ?? "TEXT"] ?? "media.text");
}

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; q?: string; page?: string }>;
}) {
  const lang = await getLang();
  const t = getT(lang);
  const { module: moduleCode, q, page } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);

  const where = moduleCode
    ? { submodules: { some: { submodule: { module: { code: moduleCode } } } } }
    : {};

  const [questions, modules] = await Promise.all([
    prisma.question.findMany({
      where,
      orderBy: { createdAt: "asc" },
      include: {
        options: { orderBy: { ord: "asc" } },
        media: { orderBy: { position: "asc" }, take: 1 },
        submodules: { include: { submodule: { include: { module: true } } } },
      },
    }),
    prisma.module.findMany({ orderBy: { order: "asc" } }),
  ]);

  const groups = new Map<string, typeof questions>();
  for (const question of questions) {
    const key = question.groupId ?? question.id;
    const list = groups.get(key) ?? [];
    list.push(question);
    groups.set(key, list);
  }

  const ordered = [...groups.values()].sort((a, b) => {
    const aTime = Math.max(...a.map((row) => row.updatedAt.getTime()));
    const bTime = Math.max(...b.map((row) => row.updatedAt.getTime()));
    return bTime - aTime;
  });

  const needle = q?.trim().toLowerCase() ?? "";
  const filtered = needle
    ? ordered.filter((group) =>
        group.some((row) => row.textFr.toLowerCase().includes(needle)),
      )
    : ordered;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageGroups = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters = Boolean(moduleCode || needle);

  const fromIndex = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const toIndex = Math.min(safePage * PAGE_SIZE, total);
  const pageNumbers = (() => {
    const values = new Set<number>([
      1,
      totalPages,
      safePage - 1,
      safePage,
      safePage + 1,
    ]);
    const sorted = [...values]
      .filter((value) => value >= 1 && value <= totalPages)
      .sort((a, b) => a - b);
    const result: (number | "gap")[] = [];
    sorted.forEach((value, index) => {
      if (index > 0 && value - sorted[index - 1] > 1) result.push("gap");
      result.push(value);
    });
    return result;
  })();

  const pageHref = (pageNumber: number) =>
    `/admin/questions?${new URLSearchParams({
      ...(moduleCode ? { module: moduleCode } : {}),
      ...(q ? { q } : {}),
      page: String(pageNumber),
    })}`;

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<ListChecks className="size-5" />}
        title={`${t("admin.questions")} (${total})`}
        subtitle={t("admin.questionsSubtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {t("admin.exportLabel")}
            </span>
            {[
              { format: "json", label: t("admin.exportJson") },
              { format: "csv", label: t("admin.exportCsv") },
              { format: "moodle", label: t("admin.exportMoodle") },
            ].map((item) => (
              <a
                key={item.format}
                href={`/api/admin/questions/export?format=${item.format}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
              >
                <Download className="size-3.5" />
                {item.label}
              </a>
            ))}
            <Link
              href={`/admin/questions/new${moduleCode ? `?module=${moduleCode}` : ""}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover"
            >
              <Plus className="size-4" />
              {t("admin.newQuestion")}
            </Link>
          </div>
        }
      />

      <form
        className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 sm:flex-row sm:items-center"
        action="/admin/questions"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder={t("admin.searchQuestionPlaceholder")}
            aria-label={t("admin.searchQuestion")}
            className="h-10 w-full rounded-xl border-0 bg-transparent pl-9 pr-3 text-sm placeholder:text-muted focus:bg-surface-muted focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <select
          name="module"
          defaultValue={moduleCode ?? ""}
          aria-label={t("admin.filterByModule")}
          className="h-10 rounded-xl border border-line bg-surface-muted px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15 sm:border-0"
        >
          <option value="">{t("admin.allModules")}</option>
          {modules.map((mod) => (
            <option key={mod.code} value={mod.code}>
              {pickLabel(lang, mod)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-10 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50"
        >
          {t("admin.filter")}
        </button>
        {hasFilters ? (
          <Link
            href="/admin/questions"
            className="inline-flex h-10 items-center px-2 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            {t("common.reset")}
          </Link>
        ) : null}
      </form>

      <ul className="space-y-2">
        {pageGroups.map((group) => {
          const primary = group[0];
          const sub = primary.submodules[0]?.submodule;
          const totalPoints = group.reduce((sum, row) => sum + row.points, 0);
          const answerCount = group.reduce((sum, row) => sum + row.options.length, 0);
          const types = new Set(group.map((row) => row.type));
          const mediaKinds = new Set(group.map((row) => row.media[0]?.kind ?? "TEXT"));
          const statusMeta = STATUS[primary.status as keyof typeof STATUS];
          const status = statusMeta ?? {
            dot: "bg-line-strong",
            label: primary.status,
          };
          const statusLabel = statusMeta ? t(statusMeta.labelKey) : primary.status;
          const Icon =
            mediaKinds.size > 1
              ? Layers
              : primary.media[0]?.kind === "IMAGE"
                ? ImageIcon
                : primary.media[0]?.kind === "AUDIO"
                  ? Music
                  : primary.media[0]?.kind === "VIDEO"
                    ? VideoIcon
                    : AlignLeft;
          const meta = [
            types.size > 1
              ? t("admin.mixedTypes")
              : primary.type === "MULTIPLE_CHOICE"
                ? t("question.multipleChoice")
                : null,
            group.length === 1
              ? t("admin.answersCount", { count: primary.options.length })
              : t("admin.answersCount", { count: answerCount }),
            mediaKinds.size > 1
              ? t("admin.mixedMedia")
              : primary.media[0]?.kind
                ? mediaLabel(primary.media[0].kind, t)
                : null,
          ].filter(Boolean).join(" · ");

          return (
            <li key={primary.groupId ?? primary.id}>
              <Link
                href={`/admin/questions/${primary.id}`}
                className="card group flex items-start gap-3.5 p-4 transition-colors hover:border-brand-200 hover:bg-surface"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-strong text-ink-soft transition-colors group-hover:bg-brand-50 group-hover:text-accent">
                  <Icon className="size-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn("size-1.5 rounded-full", status.dot)} />
                      {statusLabel}
                    </span>
                    <span aria-hidden className="text-muted/50">
                      ·
                    </span>
                    <span className="truncate">
                      {sub ? `${sub.module.code} › ${sub.code}` : t("admin.noSubmodule")}
                    </span>
                    {group.length > 1 ? (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-accent ring-1 ring-accent/20">
                        {t("admin.partsCount", { count: group.length })}
                      </span>
                    ) : null}
                  </div>

                  {group.length === 1 ? (
                    <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-ink">
                      {primary.textFr}
                    </p>
                  ) : (
                    <ul className="mt-1.5 space-y-1">
                      {group.map((row, index) => (
                        <li
                          key={row.id}
                          className="line-clamp-1 text-sm font-semibold leading-snug text-ink"
                        >
                          <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                            {t("admin.partShort", { number: index + 1 })}
                          </span>
                          {row.textFr}
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="mt-1.5 text-xs text-muted">{meta}</p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tracking-tight text-ink">
                    {formatPoints(totalPoints)}
                    <span className="ml-0.5 text-[10px] font-bold uppercase text-muted">
                      {t("common.pt")}
                    </span>
                  </p>
                  {group.length > 1 ? (
                    <p className="mt-0.5 text-[10px] font-semibold text-muted">
                      {group.map((row) => formatPoints(row.points)).join(" + ")}
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {pageGroups.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-surface-strong text-muted">
            <FileQuestion className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">{t("admin.noQuestions")}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {t("admin.noResultsHint")}
            </p>
          </div>
          <Link
            href="/admin/questions/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            Nouvelle question
          </Link>
        </div>
      ) : null}

      {total > 0 ? (
        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {t("admin.showingRange", { from: fromIndex, to: toIndex, total })}
          </p>

          {totalPages > 1 ? (
            <nav className="flex items-center gap-1" aria-label={t("common.pagination")}>
              {safePage > 1 ? (
                <Link
                  href={pageHref(safePage - 1)}
                  aria-label={t("common.previousPage")}
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
                >
                  <ChevronLeft className="size-4" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface-muted text-muted/50"
                >
                  <ChevronLeft className="size-4" />
                </span>
              )}

              {pageNumbers.map((item, index) =>
                item === "gap" ? (
                  <span
                    key={`gap-${index}`}
                    className="grid size-8 place-items-center text-xs text-muted"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <Link
                    key={item}
                    href={pageHref(item)}
                    aria-current={item === safePage ? "page" : undefined}
                    className={
                      item === safePage
                        ? "grid size-8 place-items-center rounded-lg bg-primary text-xs font-bold text-white"
                        : "grid size-8 place-items-center rounded-lg border border-line bg-surface text-xs font-bold text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
                    }
                  >
                    {item}
                  </Link>
                ),
              )}

              {safePage < totalPages ? (
                <Link
                  href={pageHref(safePage + 1)}
                  aria-label={t("common.nextPage")}
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
                >
                  <ChevronRight className="size-4" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface-muted text-muted/50"
                >
                  <ChevronRight className="size-4" />
                </span>
              )}
            </nav>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
