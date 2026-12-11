import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";

export const metadata = { title: "Créer un compte" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.user) {
    const role = (session.user as { role?: string }).role;
    redirect(isAdminRole(role) ? "/admin" : "/dashboard");
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-12">
        <AuthForm mode="register" />
      </div>

      <div className="relative hidden overflow-hidden bg-stone-950 lg:block">
        <div
          aria-hidden
          className="absolute inset-0 [background:radial-gradient(70%_60%_at_30%_10%,var(--color-brand-700),transparent_65%),radial-gradient(50%_50%_at_90%_90%,#065f4655,transparent_70%)]"
        />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <div className="flex justify-end">
            <Link href="/" className="[&_span]:text-white">
              <Logo />
            </Link>
          </div>
          <div>
            <p className="text-3xl font-extrabold leading-tight text-balance">
              Entraînement module par module
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300">
              Cinq modules officiels, correction immédiate, répétition espacée et suivi
              détaillé de vos points faibles.
            </p>
          </div>
          <p className="text-xs text-stone-500">Civic · 2026</p>
        </div>
      </div>
    </div>
  );
}
