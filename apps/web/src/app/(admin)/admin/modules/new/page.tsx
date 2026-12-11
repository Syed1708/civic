import { prisma } from "@civic/db";
import { ModuleForm } from "@/components/admin/module-form";
import { emptyModuleValues } from "@/lib/admin-content-shared";

export const metadata = { title: "Nouveau module" };

export default async function NewModulePage() {
  const [examTypes, count] = await Promise.all([
    prisma.examType.findMany({ orderBy: { order: "asc" } }),
    prisma.module.count(),
  ]);

  return (
    <div className="animate-in space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Nouveau module</h1>
        <p className="mt-1 text-sm text-muted">
          Ajoutez le libellé en français puis ses traductions.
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
