import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { QuestionEditor } from "@/components/question-editor";

export const metadata = { title: "Modifier la question" };

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const lang = await getLang();

  const [question, submodules] = await Promise.all([
    prisma.question.findUnique({
      where: { id },
      include: {
        options: { orderBy: { ord: "asc" } },
        submodules: true,
      },
    }),
    prisma.submodule.findMany({
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
      include: { module: true },
    }),
  ]);

  if (!question) notFound();

  const toTr = (fr: string | null, bn: string | null, en: string | null, ar: string | null, ps: string | null) => ({
    fr: fr ?? "",
    bn: bn ?? "",
    en: en ?? "",
    ar: ar ?? "",
    ps: ps ?? "",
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
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Modifier la question</h1>
      </header>

      <QuestionEditor
        submodules={options}
        mode="edit"
        questionId={question.id}
        initial={{
          kind: question.kind,
          status: question.status,
          submoduleId: question.submodules[0]?.submoduleId ?? options[0]?.id ?? "",
          text: toTr(question.textFr, question.textBn, question.textEn, question.textAr, question.textPs),
          explanation: toTr(
            question.explanationFr,
            question.explanationBn,
            question.explanationEn,
            question.explanationAr,
            question.explanationPs,
          ),
          options: question.options.map((option) => ({
            ord: option.ord,
            isCorrect: option.isCorrect,
            text: toTr(option.textFr, option.textBn, option.textEn, option.textAr, option.textPs),
          })),
        }}
      />
    </div>
  );
}
