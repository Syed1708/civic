import { redirect } from "next/navigation";
import { Wrench } from "lucide-react";
import { LearnerShell } from "@/components/learner-shell";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";
import { getPremiumStatus } from "@/lib/access";
import { getSiteSettings } from "@/lib/site-settings";
import { isEmailConfigured } from "@/lib/email";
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
        emailVerified: session.user.emailVerified,
      }
    : null;
  const premiumActive = session?.user
    ? (await getPremiumStatus(session.user.id)).active
    : false;
  const announcement =
    site.announcementEnabled && site.announcement?.trim() ? site.announcement.trim() : null;

  return (
    <LearnerShell
      user={user}
      premiumActive={premiumActive}
      announcement={announcement}
      emailVerificationEnabled={isEmailConfigured()}
    >
      {children}
    </LearnerShell>
  );
}
