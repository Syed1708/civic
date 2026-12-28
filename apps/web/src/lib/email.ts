import "server-only";
import type { Lang } from "@civic/core";
import { t } from "@civic/i18n";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailLayout(
  title: string,
  paragraphs: string[],
  cta?: { href: string; label: string },
  lang: Lang = "fr",
): string {
  const body = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 12px;line-height:1.6;color:#44403c;font-size:15px;">${paragraph}</p>`,
    )
    .join("");
  const button = cta
    ? `<p style="margin:20px 0 0;"><a href="${escapeHtml(cta.href)}" style="display:inline-block;background:#c2410c;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:12px;">${escapeHtml(cta.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="${escapeHtml(lang)}"><body style="margin:0;background:#faf9f8;padding:24px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;padding:28px;"><p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#c2410c;">Civic</p><h1 style="margin:0 0 18px;font-size:22px;color:#1c1917;">${escapeHtml(title)}</h1>${body}${button}<p style="margin:24px 0 0;font-size:12px;color:#78716c;">${escapeHtml(t(lang, "email.footer"))}</p></div></body></html>`;
}

export async function sendEmail(message: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
      }),
    });
    if (!response.ok) {
      console.error("Email send failed", response.status, await response.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Email send error", error);
    return false;
  }
}
