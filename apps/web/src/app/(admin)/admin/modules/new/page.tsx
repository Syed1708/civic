import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { ModuleForm } from "@/components/admin/module-form";
import { emptyModuleValues } from "@/lib/admin-content-shared";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.newModule") };
}

export default async function NewModulePage() {
  const lang = await getLang();
  const t = getT(lang);
  const [examTypes, count] = await Promise.all([
    prisma.examType.findMany({ orderBy: { order: "asc" } }),
    prisma.module.count(),
  ]);

  return (
    <div className="animate-in space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("admin.newModule")}</h1>
        <p className="mt-1 text-sm text-muted">
          {t("admin.newModuleHint")}
        </p>
      </header>

      <ModuleForm
        mode="create"
        initial={emptyModuleValues(count)}
        examTypes={examTypes.map((examType) => ({
          id: examType.id,
          code: examType.code,
          label: examType.labelFr,
        }))}
      />
    </div>
  );
}
