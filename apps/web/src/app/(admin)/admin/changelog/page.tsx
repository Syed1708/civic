import Link from "next/link";
import { History, Plus } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickText } from "@/lib/labels";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { ChangelogDeleteButton } from "@/components/admin/changelog-delete-button";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.changelogTitle") };
}

export default async function AdminChangelogPage() {
  await requireAdmin();
  const lang = await getLang();
  const t = getT(lang);
  const dateFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const entries = await prisma.changelog.findMany({ orderBy: { publishedAt: "desc" } });

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<History className="size-5" />}
        title={t("admin.changelogTitle")}
        subtitle={t("admin.changelogSubtitle")}
        actions={
          <Link
            href="/admin/changelog/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            {t("admin.newChangelog")}
          </Link>
        }
      />

      {entries.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.changelogEmpty")}
        </p>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand" className="font-mono text-[10px]">
                      {entry.version}
                    </Badge>
                    <h2 className="text-base font-extrabold tracking-tight text-ink">
                      {pickText(lang, {
                        fr: entry.titleFr,
                        bn: entry.titleBn,
                        en: entry.titleEn,
                        ar: entry.titleAr,
                      })}
                    </h2>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-muted">
                    {dateFormatter.format(entry.publishedAt)}
                  </p>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                    {pickText(lang, {
                      fr: entry.bodyFr,
                      bn: entry.bodyBn,
                      en: entry.bodyEn,
                      ar: entry.bodyAr,
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/changelog/${entry.id}`}
                    className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-sm font-bold text-ink hover:border-brand-300"
                  >
                    {t("common.edit")}
                  </Link>
                  <ChangelogDeleteButton id={entry.id} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
