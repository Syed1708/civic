import Link from "next/link";
import { redirect } from "next/navigation";
import { Flag } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { INTL_LOCALES } from "@/lib/premium-shared";
import {
  REPORT_FILTER_KEYS,
  REPORT_REASON_KEYS,
  REPORT_STATUSES,
  REPORT_STATUS_KEYS,
  isReportReason,
  isReportStatus,
  type ReportStatus,
} from "@/lib/report-shared";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { LocalizedText } from "@/components/localized-text";
import { ReportActions } from "@/components/admin/report-actions";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.reportsTitle") };
}

const STATUS_TONE: Record<ReportStatus, "brand" | "ok" | "neutral"> = {
  OPEN: "brand",
  RESOLVED: "ok",
  DISMISSED: "neutral",
};

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireAdmin();
  const actorRole = (session.user as { role?: string }).role;
  if (actorRole !== "ADMIN" && actorRole !== "EDITOR") redirect("/admin");

  const lang = await getLang();
  const t = getT(lang);
  const dateTimeFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const params = await searchParams;
  const filter: ReportStatus = isReportStatus(params.status) ? params.status : "OPEN";

  const [statusCounts, reports] = await Promise.all([
    prisma.report.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.report.findMany({
      where: { status: filter },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
        question: {
          select: {
            id: true,
            textFr: true,
            textBn: true,
            textEn: true,
            textAr: true,
            textPs: true,
            submodules: {
              take: 1,
              select: {
                submodule: {
                  select: {
                    labelFr: true,
                    labelBn: true,
                    labelEn: true,
                    labelAr: true,
                    module: {
                      select: {
                        labelFr: true,
                        labelBn: true,
                        labelEn: true,
                        labelAr: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const countMap: Record<ReportStatus, number> = { OPEN: 0, RESOLVED: 0, DISMISSED: 0 };
  for (const row of statusCounts) {
    if (isReportStatus(row.status)) countMap[row.status] = row._count._all;
  }

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Flag className="size-5" />}
        title={t("admin.reportsTitle")}
        subtitle={t("admin.reportsSubtitle")}
      />

      <div className="flex flex-wrap gap-1.5">
        {REPORT_STATUSES.map((status) => {
          const active = status === filter;
          return (
            <Link
              key={status}
              href={`/admin/reports?status=${status}`}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors",
                active
                  ? "bg-primary text-white"
                  : "border border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
              )}
            >
              {t(REPORT_FILTER_KEYS[status])}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-bold",
                  active ? "bg-surface/20 text-white" : "bg-surface-strong text-muted",
                )}
              >
                {countMap[status]}
              </span>
            </Link>
          );
        })}
      </div>

      {reports.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.reportNoReports")}
        </p>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => {
            const status: ReportStatus = isReportStatus(report.status)
              ? report.status
              : "OPEN";
            const link = report.question.submodules[0]?.submodule;
            const reasonLabel = isReportReason(report.reason)
              ? t(REPORT_REASON_KEYS[report.reason])
              : report.reason;

            return (
              <li key={report.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={STATUS_TONE[status]}
                      className="px-2 py-0 text-[10px]"
                    >
                      {t(REPORT_STATUS_KEYS[status])}
                    </Badge>
                    <Badge tone="neutral" className="px-2 py-0 text-[10px]">
                      {reasonLabel}
                    </Badge>
                    <span className="text-[11px] font-semibold text-muted">
                      {dateTimeFormatter.format(report.createdAt)}
                    </span>
                  </div>
                  {status === "OPEN" ? <ReportActions reportId={report.id} /> : null}
                </div>

                <div className="mt-3 space-y-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t("admin.reportQuestion")}
                    </p>
                    <LocalizedText
                      text={{
                        fr: report.question.textFr,
                        bn: report.question.textBn,
                        en: report.question.textEn,
                        ar: report.question.textAr,
                        ps: report.question.textPs,
                      }}
                      lang={lang}
                      primaryClassName="text-sm font-semibold text-ink leading-snug"
                      secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                    />
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
                      {link ? (
                        <span>
                          {pickLabel(lang, link.module)} · {pickLabel(lang, link)}
                        </span>
                      ) : null}
                      <Link
                        href={`/admin/questions/${report.question.id}`}
                        className="font-bold text-accent hover:underline"
                      >
                        {t("admin.reportViewQuestion")}
                      </Link>
                    </div>
                  </div>

                  {report.message ? (
                    <div className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm leading-relaxed text-ink-soft">
                      {report.message}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
                    <span>{t("admin.reportReporter")}:</span>
                    {report.user ? (
                      <Link
                        href={`/admin/users/${report.user.id}`}
                        className="font-bold text-accent hover:underline"
                      >
                        {report.user.name || report.user.email}
                      </Link>
                    ) : (
                      <span>{t("admin.reportAnonymous")}</span>
                    )}
                    {report.user?.name && report.user.email ? (
                      <span>({report.user.email})</span>
                    ) : null}
                    {report.resolvedAt ? (
                      <span>
                        ·{" "}
                        {status === "RESOLVED"
                          ? t("admin.reportResolvedMeta", {
                              date: dateTimeFormatter.format(report.resolvedAt),
                            })
                          : t("admin.reportDismissedMeta", {
                              date: dateTimeFormatter.format(report.resolvedAt),
                            })}
                      </span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
