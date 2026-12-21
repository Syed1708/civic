import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { ChangelogForm } from "@/components/admin/changelog-form";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.editChangelog") };
}

export default async function EditChangelogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const entry = await prisma.changelog.findUnique({ where: { id } });
  if (!entry) notFound();

  return (
    <div className="animate-in space-y-5">
      <div>
        <Link
          href="/admin/changelog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {t("admin.changelogTitle")}
        </Link>
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">
        {t("admin.editChangelog")}
      </h1>
      <ChangelogForm
        id={entry.id}
        initial={{
          version: entry.version,
          titleFr: entry.titleFr,
          titleBn: entry.titleBn,
          titleEn: entry.titleEn,
          titleAr: entry.titleAr,
          bodyFr: entry.bodyFr,
          bodyBn: entry.bodyBn,
          bodyEn: entry.bodyEn,
          bodyAr: entry.bodyAr,
        }}
      />
    </div>
  );
}
