import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { QuestionEditor } from "@/components/question-editor";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.editQuestion") };
}

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const [question, submodules] = await Promise.all([
    prisma.question.findUnique({
      where: { id },
      include: {
        options: { orderBy: { ord: "asc" } },
        media: { orderBy: { position: "asc" } },
        submodules: true,
      },
    }),
    prisma.submodule.findMany({
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
      include: { module: true },
    }),
  ]);

  if (!question) notFound();

  const batch = question.groupId
    ? await prisma.question.findMany({
        where: { groupId: question.groupId },
        include: {
          options: { orderBy: { ord: "asc" } },
          media: { orderBy: { position: "asc" } },
          submodules: true,
        },
        orderBy: { createdAt: "asc" },
      })
    : [question];

  const canonical = batch[0] ?? question;
  if (canonical.id !== question.id) {
    redirect(`/admin/questions/${canonical.id}`);
  }

  const toTr = (
    fr: string | null,
    bn: string | null,
    en: string | null,
    ar: string | null,
    ps: string | null,
  ) => ({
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

  const initialBlocks = batch.map((item) => {
    const primary = item.media.find((asset) => asset.kind !== "TEXT") ?? null;
    const legacyMedia = item.media
      .filter((asset) => asset.id !== primary?.id)
      .map((asset) => ({
        kind: asset.kind,
        url: asset.url ?? "",
        mimeType: asset.mimeType ?? "",
        text: toTr(asset.textFr, asset.textBn, asset.textEn, asset.textAr, asset.textPs),
        alt: toTr(asset.altFr, asset.altBn, asset.altEn, asset.altAr, asset.altPs),
      }));

    return {
      questionId: item.id,
      kind: item.kind,
      type: item.type,
      status: item.status,
      submoduleId: item.submodules[0]?.submoduleId ?? question.submodules[0]?.submoduleId ?? options[0]?.id ?? "",
      points: item.points,
      pointsAuto: item.pointsAuto,
      mediaType: primary?.kind ?? "TEXT",
      mediaUrl: primary?.url ?? "",
      mediaMimeType: primary?.mimeType ?? "",
      mediaAlt: toTr(
        primary?.altFr ?? null,
        primary?.altBn ?? null,
        primary?.altEn ?? null,
        primary?.altAr ?? null,
        primary?.altPs ?? null,
      ),
      legacyMedia,
      text: toTr(item.textFr, item.textBn, item.textEn, item.textAr, item.textPs),
      explanation: toTr(
        item.explanationFr,
        item.explanationBn,
        item.explanationEn,
        item.explanationAr,
        item.explanationPs,
      ),
      options: item.options.map((option) => ({
        ord: option.ord,
        isCorrect: option.isCorrect,
        text: toTr(option.textFr, option.textBn, option.textEn, option.textAr, option.textPs),
      })),
    };
  });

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
            {t("admin.editQuestion")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">
            {initialBlocks.length > 1
              ? t("admin.editQuestionMultiParts", { count: initialBlocks.length })
              : t("admin.editQuestionSinglePart")}
          </p>
        </div>
      </header>

      <QuestionEditor
        submodules={options}
        mode="edit"
        questionId={question.id}
        groupId={question.groupId}
        initialBlocks={initialBlocks}
      />
    </div>
  );
}
