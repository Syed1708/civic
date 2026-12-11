import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { ModuleForm } from "@/components/admin/module-form";

export const metadata = { title: "Modifier le module" };

export default async function EditModulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getLang();

  const [mod, examTypes] = await Promise.all([
    prisma.module.findUnique({
      where: { id },
      include: {
        examTypes: { select: { examTypeId: true } },
        submodules: { orderBy: { order: "asc" } },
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
          Modifiez le module et ses traductions. Le code <span className="font-mono">{mod.code}</span>{" "}
          est figé.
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
          <h2 className="text-sm font-bold text-ink">Sous-modules</h2>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Bientôt
          </span>
        </div>
        {mod.submodules.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-muted">
            Aucun sous-module dans ce module.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {mod.submodules.map((sub) => (
              <li key={sub.id} className="flex items-center gap-3 px-5 py-3">
                <span className="font-mono text-[11px] text-muted">{sub.order}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                  {pickLabel(lang, sub)}
                </span>
                <span className="font-mono text-[11px] text-muted">{sub.code}</span>
                <span className="text-xs font-semibold text-muted">quota {sub.examQuota}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-muted">
        <Link href="/admin/modules" className="font-bold text-brand-700 hover:underline">
          ← Retour aux modules
        </Link>
      </p>
    </div>
  );
}
