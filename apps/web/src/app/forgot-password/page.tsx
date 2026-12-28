import Link from "next/link";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { Logo } from "@/components/logo";
import { getSession, isAdminRole } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getInitialDarkMode } from "@/lib/theme";
import { isEmailConfigured } from "@/lib/email";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.forgotTitle") };
}

export default async function ForgotPasswordPage() {
  const session = await getSession();
  if (session?.user) {
    const role = (session.user as { role?: string }).role;
    redirect(isAdminRole(role) ? "/admin" : "/dashboard");
  }

  const initialDark = await getInitialDarkMode();

  return (
    <div className="relative grid min-h-dvh place-items-center bg-canvas px-5 py-14">
      <div className="absolute end-5 top-5">
        <DarkModeToggle initialDark={initialDark} />
      </div>
      <div className="w-full max-w-[25rem]">
        <div className="mb-7 flex justify-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
        <ForgotPasswordForm emailConfigured={isEmailConfigured()} />
      </div>
    </div>
  );
}
