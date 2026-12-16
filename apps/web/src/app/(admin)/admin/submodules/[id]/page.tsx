import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { SubmoduleForm } from "@/components/admin/submodule-form";
import { SubmoduleDeleteButton } from "@/components/admin/submodule-actions";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.editSubmodule") };
}

export default async function EditSubmodulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const [sub, modules] = await Promise.all([
    prisma.submodule.findUnique({
      where: { id },
      include: { module: true, _count: { select: { questions: true } } },
    }),
    prisma.module.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] }),
  ]);

  if (!sub) notFound();

  return (
    <div className="animate-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {pickLabel(lang, sub)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {pickLabel(lang, sub.module)} · <span className="font-mono">{sub.code}</span> ·{" "}
            {t("admin.questionsCount", { count: sub._count.questions })}
          </p>
        </div>
        <SubmoduleDeleteButton
          id={sub.id}
          label={pickLabel(lang, sub)}
          redirectTo="/admin/submodules"
        />
      </header>

      <SubmoduleForm
        mode="edit"
        submoduleId={sub.id}
        initial={{
          moduleId: sub.moduleId,
          code: sub.code,
          order: sub.order,
          examQuota: sub.examQuota,
          label: {
            fr: sub.labelFr,
            bn: sub.labelBn,
            en: sub.labelEn,
            ar: sub.labelAr,
          },
          description: sub.description ?? "",
        }}
        modules={modules.map((mod) => ({
          id: mod.id,
          code: mod.code,
          label: pickLabel(lang, mod),
        }))}
      />

      <p className="text-xs text-muted">
        <Link href="/admin/submodules" className="font-bold text-brand-700 hover:underline">
          ← {t("admin.backToSubmodules")}
        </Link>
      </p>
    </div>
  );
}
