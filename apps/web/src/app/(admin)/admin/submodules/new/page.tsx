import Link from "next/link";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { SubmoduleForm } from "@/components/admin/submodule-form";
import { emptySubmoduleValues } from "@/lib/admin-content-shared";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.newSubmodule") };
}

export default async function NewSubmodulePage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  const lang = await getLang();
  const t = getT(lang);
  const { module: moduleId } = await searchParams;

  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: { _count: { select: { submodules: true } } },
  });

  if (modules.length === 0) {
    return (
      <div className="animate-in space-y-5">
        <header>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {t("admin.newSubmodule")}
          </h1>
        </header>
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.createModuleBeforeSubmodules")}{" "}
          <Link href="/admin/modules/new" className="font-bold text-brand-700 hover:underline">
            {t("admin.newModule")}
          </Link>
        </p>
      </div>
    );
  }

  const selected = modules.find((mod) => mod.id === moduleId) ?? modules[0];

  return (
    <div className="animate-in space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {t("admin.newSubmodule")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {t("admin.attachedTo")} {pickLabel(lang, selected)}. {t("admin.newModuleHint")}
        </p>
      </header>

      <SubmoduleForm
        mode="create"
        initial={emptySubmoduleValues(selected.id, selected._count.submodules)}
        modules={modules.map((mod) => ({
          id: mod.id,
          code: mod.code,
          label: pickLabel(lang, mod),
        }))}
      />
    </div>
  );
}
