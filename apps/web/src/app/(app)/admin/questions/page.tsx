import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Questions" };

const PAGE_SIZE = 40;

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; q?: string; page?: string }>;
}) {
  await requireAdmin();
  const lang = await getLang();
  const { module: moduleCode, q, page } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);

  const where = {
    ...(moduleCode ? { submodules: { some: { submodule: { module: { code: moduleCode } } } } } : {}),
    ...(q ? { textFr: { contains: q } } : {}),
  };

  const [questions, total, modules] = await Promise.all([
    prisma.question.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        options: { orderBy: { ord: "asc" } },
        submodules: { include: { submodule: { include: { module: true } } } },
      },
    }),
    prisma.question.count({ where }),
    prisma.module.findMany({ orderBy: { order: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="animate-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
          >
            <ArrowLeft className="size-3.5" />
            Administration
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
            Questions <span className="text-base font-bold text-muted">({total})</span>
          </h1>
        </div>
        <Link
          href={`/admin/questions/new${moduleCode ? `?module=${moduleCode}` : ""}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800"
        >
          <Plus className="size-4" />
          Nouvelle question
        </Link>
      </div>

      <form className="flex flex-wrap gap-2" action="/admin/questions">
        <select
          name="module"
          defaultValue={moduleCode ?? ""}
          className="h-10 rounded-xl border border-line bg-white px-3 text-sm"
        >
          <option value="">Tous les modules</option>
          {modules.map((mod) => (
            <option key={mod.code} value={mod.code}>
              {pickLabel(lang, mod)}
            </option>
          ))}
        </select>
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Rechercher…"
          className="h-10 flex-1 rounded-xl border border-line bg-white px-3 text-sm"
        />
        <button
          type="submit"
          className="h-10 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink hover:border-brand-300"
        >
          Filtrer
        </button>
      </form>

      <ul className="space-y-2.5">
        {questions.map((question) => {
          const sub = question.submodules[0]?.submodule;
          return (
            <li key={question.id}>
              <Link href={`/admin/questions/${question.id}`} className="card block p-4 hover:border-brand-200">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={question.status === "PUBLISHED" ? "ok" : "neutral"}>
                    {question.status}
                  </Badge>
                  <Badge tone="neutral">{question.kind === "SITUATION" ? "Situation" : "Connaissance"}</Badge>
                  {sub ? <span className="text-[11px] font-semibold text-muted">{sub.module.code} › {sub.code}</span> : null}
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-semibold text-ink">{question.textFr}</p>
                <p className="mt-1 text-xs text-muted">
                  {question.options.length} réponses ·{" "}
                  {question.options.filter((o) => o.isCorrect).length} correcte
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      {questions.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">Aucune question.</p>
      ) : null}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 12).map((pageNumber) => (
            <Link
              key={pageNumber}
              href={`/admin/questions?${new URLSearchParams({
                ...(moduleCode ? { module: moduleCode } : {}),
                ...(q ? { q } : {}),
                page: String(pageNumber),
              })}`}
              className={
                pageNumber === currentPage
                  ? "grid size-9 place-items-center rounded-lg bg-brand-700 text-xs font-bold text-white"
                  : "grid size-9 place-items-center rounded-lg border border-line bg-white text-xs font-bold text-ink-soft"
              }
            >
              {pageNumber}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
