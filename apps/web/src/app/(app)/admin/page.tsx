import Link from "next/link";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Administration" };

export default async function AdminPage() {
  await requireAdmin();
  const lang = await getLang();
  const t = getT(lang);

  const [questions, modules, users, reports] = await Promise.all([
    prisma.question.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.module.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { submodules: true } } },
    }),
    prisma.user.count(),
    prisma.report.count({ where: { status: "OPEN" } }),
  ]);

  const statusCounts = Object.fromEntries(
    questions.map((row) => [row.status, row._count._all]),
  );
  const totalQuestions = questions.reduce((sum, row) => sum + row._count._all, 0);

  return (
    <div className="animate-in space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("admin.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("admin.subtitle")}</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label={t("admin.questions")} value={String(totalQuestions)} href="/admin/questions" />
        <Tile label="Publiées" value={String(statusCounts.PUBLISHED ?? 0)} />
        <Tile label="Brouillons" value={String((statusCounts.DRAFT ?? 0) + (statusCounts.REVIEW ?? 0))} />
        <Tile label="Utilisateurs" value={String(users)} />
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">{t("admin.modules")}</h2>
          <Link
            href="/admin/questions/new"
            className="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"
          >
            {t("admin.newQuestion")}
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {modules.map((mod) => (
            <li key={mod.id}>
              <Link
                href={`/admin/questions?module=${mod.code}`}
                className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: mod.color ?? "var(--color-brand-600)" }}
                  />
                  <span className="text-sm font-semibold text-ink">{pickLabel(lang, mod)}</span>
                </div>
                <span className="text-xs font-semibold text-muted">
                  {mod._count.submodules} sous-modules
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {reports > 0 ? (
        <section className="card flex items-center justify-between gap-3 p-4">
          <span className="text-sm font-semibold text-ink">
            {reports} signalement(s) en attente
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
