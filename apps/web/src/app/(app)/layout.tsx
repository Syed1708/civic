import { AdminShell } from "@/components/admin/admin-shell";
import { LearnerShell } from "@/components/learner-shell";
import { MaintenanceScreen } from "@/components/maintenance-screen";
import { getSession, isAdminRole } from "@/lib/session";
import { getPremiumStatus } from "@/lib/access";
import { getSiteSettings } from "@/lib/site-settings";
import { getInitialDarkMode } from "@/lib/theme";
import { publicPagesFromSettings } from "@/lib/public-pages";
import { isEmailConfigured } from "@/lib/email";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const darkMode = await getInitialDarkMode();

  if (session?.user && isAdminRole(role)) {
    return (
      <AdminShell
        user={{ name: session.user.name, email: session.user.email, role }}
        initialDarkMode={darkMode}
      >
        {children}
      </AdminShell>
    );
  }

  const site = await getSiteSettings();
  if (site.maintenanceMode) {
    return <MaintenanceScreen message={site.maintenanceMessage} />;
  }

  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role,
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
      initialDarkMode={darkMode}
      pages={publicPagesFromSettings(site)}
    >
      {children}
    </LearnerShell>
  );
}
