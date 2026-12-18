"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";

export interface AccessRequestSummary {
  id: string;
  status: "PENDING" | "APPROVED" | "DENIED";
  message: string;
  adminNote: string | null;
  createdAt: string;
}

export function AccessRequestSection({
  latestRequest,
}: {
  latestRequest: AccessRequestSummary | null;
}) {
  const { lang, t } = useLang();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localeTag =
    lang === "bn" ? "bn-BD" : lang === "ar" ? "ar" : lang === "ps" ? "ps-AF" : lang === "en" ? "en-GB" : "fr-FR";
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(localeTag, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(value));

  async function submit() {
    setError(null);
    setSending(true);
    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
      setMessage("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-sm font-bold text-ink">{t("premium.requestTitle")}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{t("premium.requestBody")}</p>
      </div>

      <div className="space-y-4 px-5 py-5">
        {latestRequest?.status === "PENDING" ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <h3 className="text-sm font-bold text-amber-800">{t("premium.requestPendingTitle")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
              {t("premium.requestPendingBody", { date: formatDate(latestRequest.createdAt) })}
            </p>
            <p className="mt-3 whitespace-pre-line rounded-lg bg-white/70 p-3 text-sm text-ink">
              {latestRequest.message}
            </p>
          </div>
        ) : (
          <>
            {latestRequest?.status === "DENIED" ? (
              <div className="rounded-xl border border-bad-200 bg-bad-50/60 p-4">
                <h3 className="text-sm font-bold text-bad-800">{t("premium.requestDeniedTitle")}</h3>
                <p className="mt-1 text-xs leading-relaxed text-bad-900/80">
                  {t("premium.requestDeniedBody")}
                </p>
                {latestRequest.adminNote ? (
                  <p className="mt-2 text-xs font-semibold text-ink">
                    {t("premium.requestAdminNote", { note: latestRequest.adminNote })}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <Label htmlFor="access-request-message">{t("premium.requestMessage")}</Label>
              <Textarea
                id="access-request-message"
                rows={4}
                maxLength={2000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={t("premium.requestPlaceholder")}
              />
              <p className="mt-1 text-right text-[11px] font-semibold text-muted">
                {message.length}/2000
              </p>
            </div>

            {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}

            <Button
              type="button"
              onClick={submit}
              disabled={sending || message.trim().length < 20}
            >
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              {sending ? t("premium.requestSending") : t("premium.requestSubmit")}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
