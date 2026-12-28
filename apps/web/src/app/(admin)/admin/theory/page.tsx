import Link from "next/link";
import { BookOpen, PenLine } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import type { TranslationKey } from "@civic/i18n";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.theory") };
}

const STATUS_TONE: Record<string, "neutral" | "brand" | "ok" | "bad"> = {
  DRAFT: "neutral",
  REVIEW: "brand",
  PUBLISHED: "ok",
  RETIRED: "bad",
};

const STATUS_KEYS: Record<string, TranslationKey> = {
  DRAFT: "status.draft",
  REVIEW: "status.review",
  PUBLISHED: "status.published",
  RETIRED: "status.retired",
};

export default async function AdminTheoryPage() {
  const lang = await getLang();
  const t = getT(lang);

  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      submodules: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: {
          theory: { select: { status: true, readingMinutes: true } },
        },
      },
    },
  });

  const submodules = modules.flatMap((mod) => mod.submodules);
  const written = submodules.filter((sub) => sub.theory).length;
  const published = submodules.filter((sub) => sub.theory?.status === "PUBLISHED").length;

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<BookOpen className="size-5" />}
        title={t("nav.theory")}
        subtitle={t("admin.theorySubtitle", {
          published,
          total: submodules.length,
          written,
        })}
      />

      {modules.map((mod) => (
        <section key={mod.id} className="card overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink">{pickLabel(lang, mod)}</p>
              <p className="font-mono text-[11px] text-muted">{mod.code}</p>
            </div>
            <span className="text-xs font-semibold text-muted">
              {mod.submodules.filter((sub) => sub.theory).length}/{mod.submodules.length}
            </span>
          </div>

          {mod.submodules.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-muted">
              {t("admin.noSubmodulesInModule")}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {mod.submodules.map((sub) => {
                const theory = sub.theory;
                return (
                  <li key={sub.id} className="flex items-center gap-2.5 px-4 py-2.5">
                    <span className="w-6 shrink-0 text-center font-mono text-[11px] text-muted">
                      {sub.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {pickLabel(lang, sub)}
                      </p>
                      <span className="font-mono text-[11px] text-muted">{sub.code}</span>
                    </div>
                    {theory ? (
                      <>
                        <Badge tone={STATUS_TONE[theory.status] ?? "neutral"}>
                          {t(STATUS_KEYS[theory.status] ?? "status.draft")}
                        </Badge>
                        {theory.readingMinutes != null ? (
                          <span className="hidden text-xs font-semibold text-muted sm:block">
                            {theory.readingMinutes} {t("common.min")}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <Badge tone="neutral">{t("admin.none")}</Badge>
                    )}
                    <Link
                      href={`/admin/theory/${sub.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink hover:border-brand-300"
                    >
                      <PenLine className="size-3.5" />
                      {theory ? t("common.edit") : t("admin.write")}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.createModuleAndSubmodulesFirst")}
        </p>
      ) : null}
    </div>
  );
}
