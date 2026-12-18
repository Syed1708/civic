import Link from "next/link";
import { Repeat2 } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { PracticeRunner } from "@/components/practice-runner";
import { PageHeader } from "@/components/page-header";
import { toExamQuestion } from "@/lib/content";
import type { ExamQuestion } from "@civic/core";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("review.title") };
}

export default async function ReviewPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const allowedCodes = Object.entries(access.accessible)
    .filter(([, allowed]) => allowed)
    .map(([code]) => code);

  const due =
    allowedCodes.length === 0
      ? []
      : await prisma.progress.findMany({
          where: {
            userId: session.user.id,
            nextReviewAt: { lte: new Date() },
            question: {
              status: "PUBLISHED",
              submodules: { some: { submodule: { module: { code: { in: allowedCodes } } } } },
            },
          },
          orderBy: { nextReviewAt: "asc" },
          take: 30,
          include: {
            question: {
              include: {
                options: true,
                media: { orderBy: { position: "asc" } },
                submodules: { include: { submodule: { include: { module: true } } } },
              },
            },
          },
        });

  const questions: ExamQuestion[] = due
    .filter((row) => row.question.status === "PUBLISHED")
    .map(({ question: row }) => toExamQuestion(row));

  if (questions.length === 0) {
    return (
      <div className="card w-full p-8 text-center">
        <div className="mx-auto max-w-md">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-700">
          <Repeat2 className="size-7" />
        </span>
        <h1 className="mt-4 text-lg font-extrabold text-ink">{t("progress.due")}</h1>
        <p className="mt-1.5 text-sm text-muted">
          {t("review.empty")}
        </p>
          <div className="mt-5 grid gap-2">
            <Link
              href="/exam"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white hover:bg-brand-800"
            >
              {t("exam.start")}
            </Link>
            <Link
              href="/modules"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-white text-sm font-bold text-ink hover:border-brand-300"
            >
              {t("nav.modules")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const settings = await getSettings(session.user.id, lang);

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Repeat2 className="size-5" />}
        title={t("progress.reviewNow")}
        subtitle={`${questions.length} ${t("common.questions")}`}
      />

      <PracticeRunner
        questions={questions}
        lang={lang}
        settings={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
        }}
        backHref="/dashboard"
        canPersist
      />
    </div>
  );
}
