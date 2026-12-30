import { NextResponse } from "next/server";
import type { TheoryCatalogPayload } from "@civic/core";
import { getPublishedTheoryCatalog } from "@/lib/content";
import { jsonError, requireMobileContext } from "@/lib/mobile-api";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const catalog = await getPublishedTheoryCatalog(ctx.lang);
  const payload: TheoryCatalogPayload = { modules: catalog, access: ctx.access };
  return NextResponse.json(payload);
}
