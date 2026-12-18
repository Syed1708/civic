import Link from "next/link";
import { Layers, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { ModuleDeleteButton, ModuleOrderButtons } from "@/components/admin/module-actions";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.nav.modules") };
}

export default async function AdminModulesPage() {
  const lang = await getLang();
  const t = getT(lang);

  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      submodules: { select: { _count: { select: { questions: true } } } },
    },
  });

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Layers className="size-5" />}
        title={t("admin.modules")}
        subtitle={t("admin.modulesSubtitle")}
        actions={
          <Link
            href="/admin/modules/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
          >
            <Plus className="size-4" />
            {t("admin.newModule")}
          </Link>
        }
      />

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.noModulesYet")}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {modules.map((mod, index) => {
            const questionCount = mod.submodules.reduce(
              (sum, sub) => sum + sub._count.questions,
              0,
            );
            return (
              <li key={mod.id} className="card flex items-center gap-3 p-3.5">
                <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/modules/${mod.id}`}
                      className="text-sm font-bold text-ink hover:text-brand-700"
                    >
                      {pickLabel(lang, mod)}
                    </Link>
                    <span className="font-mono text-[11px] text-muted">{mod.code}</span>
                    <span
                      className={
                        mod.isPremium
                          ? "rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700"
                          : "rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-600"
                      }
                    >
                      {mod.isPremium ? t("admin.premiumBadge") : t("admin.freeBadge")}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {t("admin.moduleMeta", {
                      submodules: mod.submodules.length,
                      questions: questionCount,
                    })}
                  </p>
                </div>

                <ModuleOrderButtons
                  id={mod.id}
                  canUp={index > 0}
                  canDown={index < modules.length - 1}
                />

                <Link
                  href={`/admin/modules/${mod.id}`}
                  className="hidden h-8 items-center rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink hover:border-brand-300 sm:inline-flex"
                >
                  {t("common.edit")}
                </Link>

                <ModuleDeleteButton id={mod.id} label={pickLabel(lang, mod)} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
