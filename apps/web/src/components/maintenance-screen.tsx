import { Wrench } from "lucide-react";
import type { Lang } from "@civic/core";
import { Logo } from "@/components/logo";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";

export async function MaintenanceScreen({
  message,
  lang,
}: {
  message?: string | null;
  lang?: Lang;
}) {
  const resolvedLang = lang ?? (await getLang());
  const t = getT(resolvedLang);

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex justify-center">
          <Logo />
        </div>
        <div className="card p-7 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-brand-200/80 bg-brand-50 text-accent">
            <Wrench className="size-5" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold leading-tight tracking-tight text-ink">
            {t("maintenance.title")}
          </h1>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
            {message?.trim() || t("maintenance.message")}
          </p>
        </div>
      </div>
    </div>
  );
}
