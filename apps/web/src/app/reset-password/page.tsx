import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { Logo } from "@/components/logo";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getInitialDarkMode } from "@/lib/theme";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.resetTitle") };
}

export default async function ResetPasswordPage() {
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
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
