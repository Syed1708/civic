import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import {
  ACCESS_REQUEST_STATUSES,
  isAccessRequestStatus,
  type AccessRequestStatusValue,
} from "@/lib/access-requests";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { AccessRequestActions } from "@/components/admin/access-request-actions";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.accessRequestsTitle") };
}

const STATUS_KEYS: Record<AccessRequestStatusValue | "ALL", string> = {
  ALL: "admin.accessRequestStatusAll",
  PENDING: "admin.accessRequestStatusPending",
  APPROVED: "admin.accessRequestStatusApproved",
  DENIED: "admin.accessRequestStatusDenied",
};

export default async function AdminAccessRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireAdmin();
  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN") redirect("/admin");

  const { status } = await searchParams;
  const filter: AccessRequestStatusValue | null = isAccessRequestStatus(status)
    ? status
    : null;

  const lang = await getLang();
  const t = getT(lang);
  const dateLocale =
    lang === "fr" ? "fr-FR" : lang === "ar" ? "ar" : lang === "bn" ? "bn-BD" : lang === "ps" ? "ps-AF" : "en-GB";
  const dateFormatter = new Intl.DateTimeFormat(dateLocale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const [counts, requests] = await Promise.all([
    prisma.accessRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.accessRequest.findMany({
      where: filter ? { status: filter } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: {
          select: {
            name: true,
            email: true,
            entitlements: {
              where: { status: "active" },
              select: { plan: true, currentPeriodEnd: true },
            },
          },
        },
      },
    }),
  ]);

  const countByStatus: Record<string, number> = {};
  for (const row of counts) countByStatus[row.status] = row._count._all;
  const total = counts.reduce((sum, row) => sum + row._count._all, 0);
  const now = new Date();

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Inbox className="size-5" />}
        title={t("admin.accessRequestsTitle")}
        subtitle={t("admin.accessRequestsSubtitle")}
      />

      <div className="flex flex-wrap gap-2">
        {(["ALL", ...ACCESS_REQUEST_STATUSES] as const).map((value) => {
          const active = value === "ALL" ? filter === null : filter === value;
          const count = value === "ALL" ? total : (countByStatus[value] ?? 0);
          const href = value === "ALL" ? "/admin/access-requests" : `/admin/access-requests?status=${value}`;
          return (
            <Link
              key={value}
              href={href}
              className={
                active
                  ? "inline-flex h-9 items-center gap-2 rounded-lg bg-brand-700 px-3 text-xs font-bold text-white"
                  : "inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink hover:border-brand-300"
              }
            >
              {t(STATUS_KEYS[value] as Parameters<typeof t>[0])}
              <span className={active ? "text-white/80" : "text-muted"}>{count}</span>
            </Link>
          );
        })}
      </div>

      {requests.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.accessRequestsEmpty")}
        </p>
      ) : (
        <ul className="space-y-3">
          {requests.map((request) => {
            const userPremium = request.user.entitlements.some(
              (row) =>
                row.plan !== "FREE" &&
                (row.currentPeriodEnd === null || row.currentPeriodEnd > now),
            );
            return (
              <li key={request.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-ink">
                        {request.user.name || request.user.email}
                      </h2>
                      <span className="text-xs text-muted">{request.user.email}</span>
                      <Badge
                        tone={
                          request.status === "APPROVED"
                            ? "ok"
                            : request.status === "DENIED"
                              ? "bad"
                              : "brand"
                        }
                      >
                        {t(STATUS_KEYS[request.status] as Parameters<typeof t>[0])}
                      </Badge>
                      <Badge tone={userPremium ? "ok" : "neutral"}>
                        {userPremium
                          ? t("admin.accessRequestCurrentPremium")
                          : t("admin.accessRequestNotPremium")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {dateFormatter.format(request.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 px-5 py-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      {t("admin.accessRequestMessage")}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">
                      {request.message}
                    </p>
                  </div>

                  {request.adminNote ? (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t("admin.accessRequestNote")}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">
                        {request.adminNote}
                      </p>
                    </div>
                  ) : null}

                  {request.status === "PENDING" ? (
                    <AccessRequestActions requestId={request.id} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
