import Link from "next/link";
import { LayoutDashboard, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.title") };
}

export default async function AdminDashboardPage() {
  const lang = await getLang();
  const t = getT(lang);

  const [questions, modules, users, reports] = await Promise.all([
    prisma.question.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.module.findMany({
      orderBy: [{ order: "asc" }, { id: "asc" }],
      include: { _count: { select: { submodules: true } } },
    }),
    prisma.user.count(),
    prisma.report.count({ where: { status: "OPEN" } }),
  ]);

  const statusCounts = Object.fromEntries(
    questions.map((row) => [row.status, row._count._all]),
  ) as Record<string, number>;
  const totalQuestions = questions.reduce((sum, row) => sum + row._count._all, 0);
  const totalSubmodules = modules.reduce((sum, mod) => sum + mod._count.submodules, 0);

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<LayoutDashboard className="size-5" />}
        title={t("admin.title")}
        subtitle={t("admin.subtitle")}
        actions={
          <>
            <Link
              href="/admin/modules/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              <Plus className="size-4" />
              {t("admin.module")}
            </Link>
            <Link
              href="/admin/questions/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
            >
              <Plus className="size-4" />
              {t("admin.newQuestion")}
            </Link>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label={t("admin.modules")} value={String(modules.length)} href="/admin/modules" />
        <Tile label={t("admin.nav.submodules")} value={String(totalSubmodules)} />
        <Tile label={t("admin.questions")} value={String(totalQuestions)} href="/admin/questions" />
        <Tile label={t("admin.nav.users")} value={String(users)} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            {t("admin.published")}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
            {statusCounts.PUBLISHED ?? 0}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            {t("admin.draftsReview")}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
            {(statusCounts.DRAFT ?? 0) + (statusCounts.REVIEW ?? 0)}
          </p>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">{t("admin.modules")}</h2>
          <Link href="/admin/modules" className="text-xs font-bold text-brand-700 hover:underline">
            {t("admin.manage")}
          </Link>
        </div>
        {modules.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">{t("admin.noModules")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {modules.map((mod) => (
              <li key={mod.id}>
                <Link
                  href={`/admin/modules/${mod.id}`}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-50/40"
                >
                  <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">
                      {pickLabel(lang, mod)}
                    </span>
                    <span className="block font-mono text-[11px] text-muted">{mod.code}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-muted">
                    {t("admin.submodulesCount", { count: mod._count.submodules })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {reports > 0 ? (
        <section className="card flex items-center justify-between gap-3 p-4">
          <span className="text-sm font-semibold text-ink">
            {t("admin.pendingReports", { count: reports })}
          </span>
          <Badge tone="bad">{reports}</Badge>
        </section>
      ) : null}
    </div>
  );
}

function Tile({ label, value, href }: { label: string; value: string; href?: string }) {
  const content = (
    <div className="card h-full p-4 transition-colors hover:border-brand-200">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}
