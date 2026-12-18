import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Lock } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getPublishedTheoryCatalog } from "@/lib/content";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.theory") };
}

export default async function TheoryPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const modules = await getPublishedTheoryCatalog(lang);
  const total = modules.reduce((sum, mod) => sum + mod.entries.length, 0);

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<BookOpen className="size-5" />}
        title={t("theory.title")}
        subtitle={t("theory.subtitle")}
        actions={<Badge tone="brand">{t("theory.sheets", { count: total })}</Badge>}
      />

      {modules.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">{t("theory.empty")}</p>
      ) : (
        <div className="space-y-4">
          {modules.map((mod) => (
            <section key={mod.code} className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-ink">{mod.label}</h2>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{mod.description}</p>
                </div>
                {access.accessible[mod.code] === false ? (
                  <Badge tone="brand" className="gap-1">
                    <Lock className="size-3" />
                    {t("premium.badge")}
                  </Badge>
                ) : (
                  <Badge tone="neutral">{t("theory.sheets", { count: mod.entries.length })}</Badge>
                )}
              </div>

              <ul className="grid gap-2.5 p-4 sm:grid-cols-2 2xl:grid-cols-3">
                {mod.entries.map((entry) => (
                  <li key={entry.submoduleCode}>
                    <Link
                      href={`/modules/${mod.code}/theory/${entry.submoduleCode}`}
                      className="group flex h-full items-start gap-3 rounded-xl border border-line bg-white p-3.5 transition-all hover:border-brand-300 hover:bg-brand-50/30"
                    >
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                        <BookOpen className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold uppercase tracking-wide text-muted">
                          {entry.submoduleLabel}
                        </span>
                        <span className="mt-0.5 block text-sm font-bold leading-snug text-ink group-hover:text-brand-700">
                          {entry.title}
                        </span>
                        {entry.readingMinutes != null ? (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                            <Clock className="size-3" />
                            {entry.readingMinutes} {t("common.min")}
                          </span>
                        ) : null}
                      </span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
