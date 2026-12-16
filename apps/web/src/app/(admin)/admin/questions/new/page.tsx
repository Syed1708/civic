import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { QuestionEditor } from "@/components/question-editor";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.newQuestion") };
}

export default async function NewQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  const { module: moduleCode } = await searchParams;
  const lang = await getLang();
  const t = getT(lang);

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
    <div className="animate-in space-y-6">
      <header className="space-y-3">
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {t("admin.questions")}
        </Link>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
            {t("admin.content")}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
            {t("admin.newQuestion")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">
            {t("admin.newQuestionHint")}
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
