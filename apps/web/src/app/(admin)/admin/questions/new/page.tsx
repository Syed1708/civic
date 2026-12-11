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
    <div className="animate-in mx-auto max-w-3xl space-y-5">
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
