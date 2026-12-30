import { NextResponse } from "next/server";
import type { MePayload } from "@civic/core";
import { getPremiumStatus } from "@/lib/access";
import { isEmailConfigured } from "@/lib/email";
import {
  jsonError,
  requireMobileContext,
  serializePremium,
  serializeSessionInfo,
  serializeSettings,
  toMobileUser,
} from "@/lib/mobile-api";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const [premium, site] = await Promise.all([getPremiumStatus(ctx.userId), getSiteSettings()]);
  const payload: MePayload = {
    user: toMobileUser({
      id: ctx.userId,
      name: ctx.authSession.user.name,
      email: ctx.authSession.user.email,
      image: ctx.authSession.user.image ?? null,
      emailVerified: ctx.authSession.user.emailVerified,
      role: ctx.role,
    }),
    settings: serializeSettings(ctx.settings),
    premium: serializePremium(premium),
    access: ctx.access,
    session: serializeSessionInfo(ctx.authSession.session),
    site: {
      registrationEnabled: site.registrationEnabled,
      maintenanceMode: site.maintenanceMode,
      maintenanceMessage: site.maintenanceMessage,
      announcementEnabled: site.announcementEnabled,
      announcement: site.announcement,
      emailVerificationEnabled: isEmailConfigured(),
    },
  };

  return NextResponse.json(payload);
}
