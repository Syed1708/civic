import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { TheoryForm } from "@/components/admin/theory-form";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.writeTheory") };
}

export default async function EditTheoryPage({
  params,
}: {
  params: Promise<{ submoduleId: string }>;
}) {
  const { submoduleId } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const sub = await prisma.submodule.findUnique({
    where: { id: submoduleId },
    include: { module: true, theory: true },
  });

  if (!sub) notFound();

  const theory = sub.theory;

  return (
    <div className="animate-in space-y-5">
      <Link
        href="/admin/theory"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        {t("theory.title")}
      </Link>

      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {pickLabel(lang, sub)}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {pickLabel(lang, sub.module)} · <span className="font-mono">{sub.code}</span>
        </p>
      </header>

      <TheoryForm
        submoduleId={sub.id}
        hasTheory={Boolean(theory)}
        initial={{
          status: theory?.status ?? "DRAFT",
          title: {
            fr: theory?.titleFr ?? "",
            bn: theory?.titleBn ?? "",
            en: theory?.titleEn ?? "",
            ar: theory?.titleAr ?? "",
            ps: theory?.titlePs ?? "",
          },
          body: {
            fr: theory?.bodyFr ?? "",
            bn: theory?.bodyBn ?? "",
            en: theory?.bodyEn ?? "",
            ar: theory?.bodyAr ?? "",
            ps: theory?.bodyPs ?? "",
          },
          readingMinutes: theory?.readingMinutes ?? null,
        }}
      />
    </div>
  );
}
