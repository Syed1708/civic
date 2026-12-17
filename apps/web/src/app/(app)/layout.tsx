import { redirect } from "next/navigation";
import { Megaphone, Wrench } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";
import { getSiteSettings } from "@/lib/site-settings";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session?.user && isAdminRole((session.user as { role?: string }).role)) {
    redirect("/admin");
  }

  const site = await getSiteSettings();
  if (site.maintenanceMode) {
    const lang = await getLang();
    const t = getT(lang);
    return (
      <div className="grid min-h-dvh place-items-center bg-stone-50 px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-5 flex justify-center">
            <Logo />
          </div>
          <div className="card p-6 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Wrench className="size-5" />
            </span>
            <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
              {t("maintenance.title")}
            </h1>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
              {site.maintenanceMessage?.trim() || t("maintenance.message")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role: (session.user as { role?: string }).role,
      }
    : null;

  return (
    <div className="mx-auto min-h-dvh w-full sm:w-[90%] lg:w-[85%]">
      <SiteHeader user={user} />
      {site.announcementEnabled && site.announcement?.trim() ? (
        <div className="border-b border-brand-200 bg-brand-50/60">
          <div className="flex w-full items-start gap-2.5 px-4 py-2.5 text-sm font-medium text-brand-900 sm:px-6">
            <Megaphone className="mt-0.5 size-4 shrink-0 text-brand-700" />
            <p className="whitespace-pre-line">{site.announcement.trim()}</p>
          </div>
        </div>
      ) : null}
      <main className="w-full px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
