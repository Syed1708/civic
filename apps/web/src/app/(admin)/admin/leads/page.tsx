import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";
import {
  LEAD_STATUSES,
  LEAD_STATUS_KEYS,
  isLeadStatus,
  type LeadStatus,
} from "@/lib/b2b-shared";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { LeadStatusSelect } from "@/components/admin/lead-status-select";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.leadsTitle") };
}

const STATUS_TONE: Record<LeadStatus, "brand" | "ok" | "neutral" | "bad"> = {
  NEW: "brand",
  CONTACTED: "brand",
  QUOTED: "brand",
  WON: "ok",
  LOST: "neutral",
};

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireAdmin();
  const actorRole = (session.user as { role?: string }).role;
  if (actorRole !== "ADMIN") redirect("/admin");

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
  const filter: LeadStatus = isLeadStatus(params.status) ? params.status : "NEW";

  const [statusCounts, leads] = await Promise.all([
    prisma.b2BLead.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.b2BLead.findMany({
      where: { status: filter },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const countMap: Record<LeadStatus, number> = {
    NEW: 0,
    CONTACTED: 0,
    QUOTED: 0,
    WON: 0,
    LOST: 0,
  };
  for (const row of statusCounts) {
    if (isLeadStatus(row.status)) countMap[row.status] = row._count._all;
  }

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Building2 className="size-5" />}
        title={t("admin.leadsTitle")}
        subtitle={t("admin.leadsSubtitle")}
      />

      <div className="flex flex-wrap gap-1.5">
        {LEAD_STATUSES.map((status) => {
          const active = status === filter;
          return (
            <Link
              key={status}
              href={`/admin/leads?status=${status}`}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors",
                active
                  ? "bg-primary text-white"
                  : "border border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
              )}
            >
              {t(LEAD_STATUS_KEYS[status])}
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

      {leads.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">{t("admin.leadNoLeads")}</p>
      ) : (
        <ul className="space-y-3">
          {leads.map((lead) => {
            const status: LeadStatus = isLeadStatus(lead.status) ? lead.status : "NEW";
            return (
              <li key={lead.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold tracking-tight text-ink">
                        {lead.orgName}
                      </h2>
                      <Badge tone={STATUS_TONE[status]} className="px-2 py-0 text-[10px]">
                        {t(LEAD_STATUS_KEYS[status])}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-muted">
                      {t("admin.leadReceived", { date: dateTimeFormatter.format(lead.createdAt) })}
                    </p>
                  </div>
                  <LeadStatusSelect leadId={lead.id} status={status} />
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-surface-muted px-3.5 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t("admin.leadContact")}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-ink">{lead.contactName}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted">
                      <a href={`mailto:${lead.email}`} className="text-accent hover:underline">
                        {lead.email}
                      </a>
                      {lead.phone ? (
                        <a href={`tel:${lead.phone}`} className="text-accent hover:underline">
                          {lead.phone}
                        </a>
                      ) : null}
                      {lead.learners ? (
                        <span>{t("admin.leadLearners", { count: lead.learners })}</span>
                      ) : null}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-muted px-3.5 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t("admin.leadMessage")}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                      {lead.message}
                    </p>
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
