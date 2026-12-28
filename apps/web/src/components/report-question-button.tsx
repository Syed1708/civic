"use client";

import { useState } from "react";
import { Check, Flag, X } from "lucide-react";
import type { Lang } from "@civic/core";
import { getT } from "@/lib/i18n";
import { TurnstileWidget, useCaptchaToken } from "@/components/turnstile-widget";
import {
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  REPORT_REASONS,
  REPORT_REASON_KEYS,
  isReportReason,
  type ReportReason,
} from "@/lib/report-shared";

export function ReportQuestionButton({
  questionId,
  lang,
  requireCaptcha,
}: {
  questionId: string;
  lang: Lang;
  requireCaptcha?: boolean;
}) {
  const t = getT(lang);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("WRONG_ANSWER");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"success" | "duplicate" | null>(null);
  const captcha = useCaptchaToken();
  const showCaptcha = Boolean(requireCaptcha) && Boolean(captcha.siteKey);

  function close() {
    if (busy) return;
    setOpen(false);
    setReason("WRONG_ANSWER");
    setMessage("");
    setError(null);
    setOutcome(null);
    if (showCaptcha) captcha.reset();
  }

  async function submit() {
    if (busy) return;
    const trimmed = message.trim();
    if (trimmed.length < REPORT_MESSAGE_MIN || trimmed.length > REPORT_MESSAGE_MAX) {
      setError(t("report.errorInvalid"));
      return;
    }
    if (showCaptcha && !captcha.token) {
      setError(t("captcha.required"));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          reason,
          message: trimmed,
          captchaToken: showCaptcha ? (captcha.token ?? undefined) : undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (response.ok) {
        setOutcome("success");
        return;
      }
      const code = typeof data.error === "string" ? data.error : "";
      if (code === "report_duplicate") {
        setOutcome("duplicate");
      } else if (code === "rate_limited") {
        setError(t("report.errorRateLimited"));
      } else if (code === "captcha_failed") {
        setError(t("captcha.failed"));
      } else if (code === "question_not_found") {
        setError(t("report.errorNotFound"));
      } else if (code === "invalid_message" || code === "invalid_reason" || code === "invalid_question") {
        setError(t("report.errorInvalid"));
      } else {
        setError(t("report.errorGeneric"));
      }
    } catch {
      setError(t("report.errorGeneric"));
    } finally {
      setBusy(false);
      if (showCaptcha) captcha.reset();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition-colors hover:text-accent"
      >
        <Flag className="size-3.5" />
        {t("report.button")}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-stone-950/40 p-4"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("report.title")}
            className="card w-full max-w-md p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-extrabold tracking-tight text-ink">
                {t("report.title")}
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label={t("common.close")}
                className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-muted hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            {outcome ? (
              <div className="mt-4 space-y-4">
                <p className="flex items-start gap-2 rounded-xl bg-ok-50 px-3.5 py-3 text-sm font-semibold text-ok-800">
                  <Check className="mt-0.5 size-4 shrink-0 text-ok-700" />
                  {outcome === "success" ? t("report.success") : t("report.duplicate")}
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
                >
                  {t("common.close")}
                </button>
              </div>
            ) : (
              <form
                className="mt-4 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <label className="grid gap-1.5">
                  <span className="text-xs font-bold text-muted">
                    {t("report.reasonLabel")}
                  </span>
                  <select
                    value={reason}
                    onChange={(event) => {
                      if (isReportReason(event.target.value)) setReason(event.target.value);
                    }}
                    className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    {REPORT_REASONS.map((value) => (
                      <option key={value} value={value}>
                        {t(REPORT_REASON_KEYS[value])}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1.5">
                  <span className="text-xs font-bold text-muted">
                    {t("report.messageLabel")}
                  </span>
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    rows={4}
                    maxLength={REPORT_MESSAGE_MAX}
                    placeholder={t("report.messagePlaceholder")}
                    className="w-full resize-y rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                </label>

                {showCaptcha ? (
                  <TurnstileWidget
                    siteKey={captcha.siteKey}
                    onToken={captcha.setToken}
                    resetKey={captcha.resetKey}
                  />
                ) : null}

                {error ? (
                  <p className="text-xs font-semibold text-bad-700">{error}</p>
                ) : null}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={close}
                    disabled={busy}
                    className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300 disabled:opacity-50"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50"
                  >
                    {busy ? t("report.sending") : t("report.submit")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
