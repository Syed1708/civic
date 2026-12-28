import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Logo } from "@/components/logo";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("auth.resetTitle") };
}

export default function ResetPasswordPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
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
