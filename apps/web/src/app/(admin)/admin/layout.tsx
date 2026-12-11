import { requireAdmin } from "@/lib/session";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = { title: "Administration" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const role = (session.user as { role?: string }).role;

  return (
    <AdminShell
      user={{ name: session.user.name, email: session.user.email, role }}
    >
      {children}
    </AdminShell>
  );
}
