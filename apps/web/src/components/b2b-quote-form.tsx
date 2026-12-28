"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { Lang } from "@civic/core";
import { getT } from "@/lib/i18n";
import { B2B_LIMITS, isValidLeadEmail } from "@/lib/b2b-shared";
import { TurnstileWidget, useCaptchaToken } from "@/components/turnstile-widget";

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15";

export function B2bQuoteForm({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const [orgName, setOrgName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [learners, setLearners] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const captcha = useCaptchaToken();

  async function submit() {
    if (busy) return;
    const org = orgName.trim();
    const contact = contactName.trim();
    const mail = email.trim();
    const body = message.trim();

    if (
      org.length < B2B_LIMITS.orgName.min ||
      org.length > B2B_LIMITS.orgName.max ||
      contact.length < B2B_LIMITS.contactName.min ||
      contact.length > B2B_LIMITS.contactName.max ||
      !isValidLeadEmail(mail) ||
      body.length < B2B_LIMITS.message.min ||
      body.length > B2B_LIMITS.message.max
    ) {
      setError(t("b2b.errorInvalid"));
      return;
    }

    let learnersValue: number | null = null;
    if (learners.trim()) {
      const parsed = Number(learners);
      if (
        !Number.isInteger(parsed) ||
        parsed < 1 ||
        parsed > B2B_LIMITS.learnersMax
      ) {
        setError(t("b2b.errorInvalid"));
        return;
      }
      learnersValue = parsed;
    }

    if (captcha.siteKey && !captcha.token) {
      setError(t("captcha.required"));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/organismes/demandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgName: org,
          contactName: contact,
          email: mail,
          phone: phone.trim(),
          learners: learnersValue,
          message: body,
          captchaToken: captcha.token ?? undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (response.ok) {
        setSent(true);
        return;
      }
      if (data.error === "rate_limited") {
        setError(t("b2b.errorRateLimited"));
      } else if (data.error === "captcha_failed") {
        setError(t("captcha.failed"));
      } else if (typeof data.error === "string" && data.error.startsWith("invalid_")) {
        setError(t("b2b.errorInvalid"));
      } else {
        setError(t("b2b.errorGeneric"));
      }
    } catch {
      setError(t("b2b.errorGeneric"));
    } finally {
      setBusy(false);
      if (captcha.siteKey) captcha.reset();
    }
  }

  if (sent) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-ok-50 px-4 py-3 text-sm font-semibold text-ok-800">
        <Check className="mt-0.5 size-4 shrink-0 text-ok-700" />
        {t("b2b.success")}
      </p>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="grid gap-1.5">
        <span className="text-xs font-bold text-ink-soft">{t("b2b.orgLabel")}</span>
        <input
          type="text"
          value={orgName}
          onChange={(event) => setOrgName(event.target.value)}
          maxLength={B2B_LIMITS.orgName.max}
          required
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-ink-soft">{t("b2b.contactLabel")}</span>
          <input
            type="text"
            value={contactName}
            onChange={(event) => setContactName(event.target.value)}
            maxLength={B2B_LIMITS.contactName.max}
            required
            className={inputClass}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-ink-soft">{t("b2b.emailLabel")}</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={B2B_LIMITS.emailMax}
            required
            className={inputClass}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-ink-soft">
            {t("b2b.phoneLabel")}{" "}
            <span className="font-medium text-muted">({t("common.optional")})</span>
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={B2B_LIMITS.phoneMax}
            className={inputClass}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-ink-soft">
            {t("b2b.learnersLabel")}{" "}
            <span className="font-medium text-muted">({t("common.optional")})</span>
          </span>
          <input
            type="number"
            min={1}
            max={B2B_LIMITS.learnersMax}
            value={learners}
            onChange={(event) => setLearners(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <label className="grid gap-1.5">
        <span className="text-xs font-bold text-ink-soft">{t("b2b.messageLabel")}</span>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          maxLength={B2B_LIMITS.message.max}
          placeholder={t("b2b.messagePlaceholder")}
          required
          className="w-full resize-y rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
        />
      </label>

      {captcha.siteKey ? (
        <TurnstileWidget
          siteKey={captcha.siteKey}
          onToken={captcha.setToken}
          resetKey={captcha.resetKey}
        />
      ) : null}

      {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
      >
        {busy ? t("b2b.sending") : t("b2b.submit")}
      </button>
    </form>
  );
}
