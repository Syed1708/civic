import Link from "next/link";
import { Layers, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { ModuleDeleteButton, ModuleOrderButtons } from "@/components/admin/module-actions";

export const metadata = { title: "Modules" };

export default async function AdminModulesPage() {
  const lang = await getLang();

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
        title="Modules"
        subtitle="Créez et réorganisez les modules du programme."
        actions={
          <Link
            href="/admin/modules/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
          >
            <Plus className="size-4" />
            Nouveau module
          </Link>
        }
      />

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          Aucun module pour le moment.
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
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {mod.submodules.length} sous-module(s) · {questionCount} question(s)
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
                  Modifier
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
