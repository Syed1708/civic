import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export function isAdminRole(role?: string | null): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN" && role !== "EDITOR") redirect("/dashboard");
  return session;
}
