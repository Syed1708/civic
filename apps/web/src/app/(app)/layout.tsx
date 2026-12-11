import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getSession, isAdminRole } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session?.user && isAdminRole((session.user as { role?: string }).role)) {
    redirect("/admin");
  }
  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role: (session.user as { role?: string }).role,
      }
    : null;

  return (
    <div className="min-h-dvh">
      <SiteHeader user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
