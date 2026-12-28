import Link from "next/link";
import { Box, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  SubmoduleDeleteButton,
  SubmoduleOrderButtons,
} from "@/components/admin/submodule-actions";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.nav.submodules") };
}

export default async function AdminSubmodulesPage() {
  const lang = await getLang();
  const t = getT(lang);

  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      submodules: {
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: { _count: { select: { questions: true } } },
      },
    },
  });

  const total = modules.reduce((sum, mod) => sum + mod.submodules.length, 0);

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Box className="size-5" />}
        title={`${t("admin.nav.submodules")} (${total})`}
        subtitle={t("admin.submodulesSubtitle")}
        actions={
          <Link
            href="/admin/submodules/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            {t("admin.newSubmodule")}
          </Link>
        }
      />

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.createModuleFirst")}
        </p>
      ) : (
        modules.map((mod) => (
          <section key={mod.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
              <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">{pickLabel(lang, mod)}</p>
                <p className="font-mono text-[11px] text-muted">{mod.code}</p>
              </div>
              <Link
                href={`/admin/submodules/new?module=${mod.id}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink hover:border-brand-300"
              >
                <Plus className="size-3.5" />
                {t("admin.add")}
              </Link>
            </div>

            {mod.submodules.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">
                {t("admin.noSubmodulesInModule")}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {mod.submodules.map((sub, index) => (
                  <li key={sub.id} className="flex items-center gap-2.5 px-4 py-2.5">
                    <span className="w-6 shrink-0 text-center font-mono text-[11px] text-muted">
                      {sub.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/submodules/${sub.id}`}
                        className="block truncate text-sm font-semibold text-ink hover:text-accent"
                      >
                        {pickLabel(lang, sub)}
                      </Link>
                      <span className="font-mono text-[11px] text-muted">{sub.code}</span>
                    </div>
                    <Badge tone="neutral">
                      {t("admin.questionsCount", { count: sub._count.questions })}
                    </Badge>
                    <span className="hidden text-xs font-semibold text-muted sm:block">
                      {t("admin.quota", { quota: sub.examQuota })}
                    </span>
                    <SubmoduleOrderButtons
                      id={sub.id}
                      canUp={index > 0}
                      canDown={index < mod.submodules.length - 1}
                    />
                    <Link
                      href={`/admin/submodules/${sub.id}`}
                      className="hidden h-8 items-center rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink hover:border-brand-300 sm:inline-flex"
                    >
                      {t("common.edit")}
                    </Link>
                    <SubmoduleDeleteButton id={sub.id} label={pickLabel(lang, sub)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
