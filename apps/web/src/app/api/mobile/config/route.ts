import { NextResponse } from "next/server";
import type { MobileConfig } from "@civic/core";
import { isGoogleConfigured } from "@/lib/auth";
import { isCaptchaConfigured } from "@/lib/captcha";
import { isEmailConfigured } from "@/lib/email";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const site = await getSiteSettings();
  const captchaEnabled = isCaptchaConfigured();
  const captchaSiteKey = captchaEnabled
    ? (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? null)
    : null;

  const payload: MobileConfig = {
    registrationEnabled: site.registrationEnabled,
    maintenanceMode: site.maintenanceMode,
    maintenanceMessage: site.maintenanceMessage,
    announcement:
      site.announcementEnabled && site.announcement?.trim() ? site.announcement.trim() : null,
    googleEnabled: isGoogleConfigured(),
    captchaEnabled,
    captchaSiteKey,
    emailConfigured: isEmailConfigured(),
    defaultUiLanguage: site.defaultUiLanguage,
    defaultQuestionLanguage: site.defaultQuestionLanguage,
  };

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}
