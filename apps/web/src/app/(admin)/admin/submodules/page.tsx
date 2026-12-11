import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { Badge } from "@/components/ui/badge";
import {
  SubmoduleDeleteButton,
  SubmoduleOrderButtons,
} from "@/components/admin/submodule-actions";

export const metadata = { title: "Sous-modules" };

export default async function AdminSubmodulesPage() {
  const lang = await getLang();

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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Sous-modules <span className="text-base font-bold text-muted">({total})</span>
          </h1>
          <p className="mt-1 text-sm text-muted">
            Chaque sous-module appartient à un module et porte le quota utilisé par les examens.
          </p>
        </div>
        <Link
          href="/admin/submodules/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
        >
          <Plus className="size-4" />
          Nouveau sous-module
        </Link>
      </header>

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          Créez d&apos;abord un module.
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
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-xs font-bold text-ink hover:border-brand-300"
              >
                <Plus className="size-3.5" />
                Ajouter
              </Link>
            </div>

            {mod.submodules.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">
                Aucun sous-module dans ce module.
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
                        className="block truncate text-sm font-semibold text-ink hover:text-brand-700"
                      >
                        {pickLabel(lang, sub)}
                      </Link>
                      <span className="font-mono text-[11px] text-muted">{sub.code}</span>
                    </div>
                    <Badge tone="neutral">{sub._count.questions} questions</Badge>
                    <span className="hidden text-xs font-semibold text-muted sm:block">
                      quota {sub.examQuota}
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
                      Modifier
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
