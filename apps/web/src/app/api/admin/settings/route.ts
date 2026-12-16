import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getRequestT } from "@/lib/server-i18n";
import {
  updateSiteSettings,
  validateSiteSettings,
  type SiteSettingsInput,
} from "@/lib/site-settings";

export async function PATCH(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || role !== "ADMIN") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: SiteSettingsInput;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const t = await getRequestT();
  const problem = validateSiteSettings(payload, t);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  try {
    await updateSiteSettings(payload, session.user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
