import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { QuestionEditor } from "@/components/question-editor";

export const metadata = { title: "Nouvelle question" };

export default async function NewQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  await requireAdmin();
  const { module: moduleCode } = await searchParams;
  const lang = await getLang();

  const submodules = await prisma.submodule.findMany({
    orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
    include: { module: true },
  });

  const options = submodules.map((sub) => ({
    id: sub.id,
    code: sub.code,
    label: pickLabel(lang, sub),
    moduleCode: sub.module.code,
  }));

  return (
    <div className="animate-in mx-auto max-w-3xl space-y-5">
      <Link
        href="/admin/questions"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        Questions
      </Link>

      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Nouvelle question</h1>
        <p className="mt-1 text-sm text-muted">
          Ajoutez le français puis les traductions. Une seule réponse correcte.
        </p>
      </header>

      <QuestionEditor submodules={options} initialModuleCode={moduleCode} mode="create" />
    </div>
  );
}
