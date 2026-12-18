import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { ModuleForm } from "@/components/admin/module-form";
import {
  SubmoduleDeleteButton,
  SubmoduleOrderButtons,
} from "@/components/admin/submodule-actions";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.editModule") };
}

export default async function EditModulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const [mod, examTypes] = await Promise.all([
    prisma.module.findUnique({
      where: { id },
      include: {
        examTypes: { select: { examTypeId: true } },
        submodules: {
          orderBy: [{ order: "asc" }, { id: "asc" }],
          include: { _count: { select: { questions: true } } },
        },
      },
    }),
    prisma.examType.findMany({ orderBy: { order: "asc" } }),
  ]);

  if (!mod) notFound();

  return (
    <div className="animate-in space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {pickLabel(lang, mod)}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {t("admin.editModuleHintBefore")}{" "}
          <span className="font-mono">{mod.code}</span> {t("admin.editModuleHintAfter")}
        </p>
      </header>

      <ModuleForm
        mode="edit"
        moduleId={mod.id}
        initial={{
          code: mod.code,
          order: mod.order,
          icon: mod.icon ?? "BookOpen",
          color: mod.color ?? "#c2410c",
          isPremium: mod.isPremium,
          label: {
            fr: mod.labelFr,
            bn: mod.labelBn,
            en: mod.labelEn,
            ar: mod.labelAr,
          },
          description: {
            fr: mod.descriptionFr ?? "",
            bn: mod.descriptionBn ?? "",
            en: mod.descriptionEn ?? "",
            ar: mod.descriptionAr ?? "",
          },
          examTypeIds: mod.examTypes.map((link) => link.examTypeId),
        }}
        examTypes={examTypes.map((examType) => ({
          id: examType.id,
          code: examType.code,
          label: examType.labelFr,
        }))}
      />

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">
            {t("admin.nav.submodules")}{" "}
            <span className="text-xs font-bold text-muted">({mod.submodules.length})</span>
          </h2>
          <Link
            href={`/admin/submodules/new?module=${mod.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-xs font-bold text-ink hover:border-brand-300"
          >
            <Plus className="size-3.5" />
            {t("admin.add")}
          </Link>
        </div>
        {mod.submodules.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-muted">
            {t("admin.noSubmodulesInModule")}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {mod.submodules.map((sub, index) => (
              <li key={sub.id} className="flex items-center gap-2.5 px-5 py-2.5">
                <span className="w-6 shrink-0 text-center font-mono text-[11px] text-muted">
                  {sub.order}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/submodules/${sub.id}`}
                    className="block truncate text-sm font-semibold text-ink hover:text-brand-700"
                  >
                    {pickLabel(lang, sub)}
                  </Link>
                  <span className="font-mono text-[11px] text-muted">{sub.code}</span>
                </div>
                <span className="hidden text-xs font-semibold text-muted sm:block">
                  {t("admin.submoduleMeta", {
                    questions: sub._count.questions,
                    quota: sub.examQuota,
                  })}
                </span>
                <SubmoduleOrderButtons
                  id={sub.id}
                  canUp={index > 0}
                  canDown={index < mod.submodules.length - 1}
                />
                <Link
                  href={`/admin/submodules/${sub.id}`}
                  className="hidden h-8 items-center rounded-lg border border-line bg-white px-2.5 text-xs font-bold text-ink hover:border-brand-300 sm:inline-flex"
                >
                  {t("common.edit")}
                </Link>
                <SubmoduleDeleteButton id={sub.id} label={pickLabel(lang, sub)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-muted">
        <Link href="/admin/modules" className="font-bold text-brand-700 hover:underline">
          ← {t("admin.backToModules")}
        </Link>
      </p>
    </div>
  );
}
