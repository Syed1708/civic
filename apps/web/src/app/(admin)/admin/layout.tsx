import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getInitialDarkMode } from "@/lib/theme";
import { AdminShell } from "@/components/admin/admin-shell";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.title") };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const role = (session.user as { role?: string }).role;
  const darkMode = await getInitialDarkMode();

  return (
    <AdminShell
      user={{ name: session.user.name, email: session.user.email, role }}
      initialDarkMode={darkMode}
    >
      {children}
    </AdminShell>
  );
}
