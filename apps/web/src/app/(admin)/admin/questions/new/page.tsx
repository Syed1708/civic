import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { QuestionEditor } from "@/components/question-editor";

export const metadata = { title: "Nouvelle question" };

export default async function NewQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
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
    <div className="animate-in mx-auto max-w-3xl space-y-6">
      <header className="space-y-3">
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          Questions
        </Link>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
            Contenu
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
            Nouvelle question
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">
            Rédigez l&apos;énoncé en français, puis les traductions. Une question peut
            contenir plusieurs parties, chacune notée séparément.
          </p>
        </div>
      </header>

      <QuestionEditor
        submodules={options}
        initialModuleCode={moduleCode}
        mode="create"
      />
    </div>
  );
}
