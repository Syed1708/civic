import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { ChangelogForm } from "@/components/admin/changelog-form";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.newChangelog") };
}

const EMPTY = {
  version: "",
  titleFr: "",
  titleBn: "",
  titleEn: "",
  titleAr: "",
  bodyFr: "",
  bodyBn: "",
  bodyEn: "",
  bodyAr: "",
};

export default async function NewChangelogPage() {
  await requireAdmin();
  const lang = await getLang();
  const t = getT(lang);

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
        {t("admin.newChangelog")}
      </h1>
      <ChangelogForm initial={EMPTY} />
    </div>
  );
}
