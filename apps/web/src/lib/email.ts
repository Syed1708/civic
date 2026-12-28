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

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripHtml(value: string): string {
  return decodeEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function emailLayout(
  title: string,
  paragraphs: string[],
  cta?: { href: string; label: string },
  lang: Lang = "fr",
  preheader?: string,
): string {
  const dir = lang === "ar" || lang === "ps" ? "rtl" : "ltr";
  const font =
    "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const preview = preheader ?? stripHtml(paragraphs[0] ?? title).slice(0, 140);
  const body = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px;font-family:${font};font-size:15px;line-height:1.65;color:#44403c;">${paragraph}</p>`,
    )
    .join("");
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0;"><tr><td align="${dir === "rtl" ? "right" : "left"}"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:12px;background-color:#c2410c;"><a href="${escapeHtml(cta.href)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${font};font-size:15px;font-weight:700;line-height:1;color:#ffffff;text-decoration:none;border-radius:12px;">${escapeHtml(cta.label)}</a></td></tr></table></td></tr></table>`
    : "";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const footer = escapeHtml(t(lang, "email.footer"));
  const pad = dir === "rtl" ? "right" : "left";

  return `<!doctype html>
<html lang="${escapeHtml(lang)}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f5f4;-webkit-text-size-adjust:100%;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#f5f5f4;">${escapeHtml(preview)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f5f4;">
      <tr>
        <td align="center" style="padding:36px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
            <tr>
              <td style="padding:0 0 18px 2px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="width:30px;height:30px;border-radius:8px;background-color:#c2410c;font-family:${font};font-size:16px;font-weight:800;color:#ffffff;text-align:center;line-height:30px;">C</td>
                    <td style="padding-${pad}:10px;font-family:${font};font-size:18px;font-weight:800;letter-spacing:-0.01em;color:#1c1917;">Civic</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="height:5px;background-color:#c2410c;font-size:0;line-height:0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding:32px 32px 30px;">
                      <h1 style="margin:0 0 16px;font-family:${font};font-size:22px;line-height:1.3;font-weight:800;letter-spacing:-0.01em;color:#1c1917;">${escapeHtml(title)}</h1>
                      ${body}${button}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 10px 0;font-family:${font};font-size:12px;line-height:1.6;color:#78716c;text-align:center;">
                <p style="margin:0 0 8px;">${footer}</p>
                <p style="margin:0;"><a href="${escapeHtml(appUrl)}" target="_blank" style="color:#c2410c;text-decoration:none;font-weight:600;">Civic</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<head[\s\S]*?<\/head>/gi, "")
      .replace(/<div[^>]*display:\s*none[^>]*>[\s\S]*?<\/div>/gi, "")
      .replace(
        /<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
        (_match: string, href: string, label: string) => {
          const cleanLabel = label.replace(/<[^>]+>/g, "").trim();
          const decodedHref = decodeEntities(href);
          return cleanLabel ? `${cleanLabel} (${decodedHref})` : decodedHref;
        },
      )
      .replace(/<\s*(br|hr)\s*\/?>/gi, "\n")
      .replace(/<\s*\/\s*(p|div|h[1-6]|tr|li|table)\s*>/gi, "\n")
      .replace(/<\s*\/\s*(td|th)\s*>/gi, "  ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function sendEmail(message: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  const text = message.text ?? htmlToText(message.html);
  if (process.env.EMAIL_DEV_OUTBOX === "1" && process.env.NODE_ENV !== "production") {
    console.info(`[email outbox] to=${message.to} subject=${message.subject}\n${text}`);
    return true;
  }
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
        text,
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
