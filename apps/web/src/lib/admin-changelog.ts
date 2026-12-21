import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";

export interface ChangelogFields {
  version: string;
  titleFr: string;
  titleBn: string;
  titleEn: string;
  titleAr: string;
  bodyFr: string;
  bodyBn: string;
  bodyEn: string;
  bodyAr: string;
}

export interface ChangelogPayload {
  version?: unknown;
  titleFr?: unknown;
  titleBn?: unknown;
  titleEn?: unknown;
  titleAr?: unknown;
  bodyFr?: unknown;
  bodyBn?: unknown;
  bodyEn?: unknown;
  bodyAr?: unknown;
}

const MAX_VERSION = 40;
const MAX_TITLE = 200;
const MAX_BODY = 20000;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parsePayload(payload: ChangelogPayload): { valid: boolean; data: ChangelogFields } {
  const data: ChangelogFields = {
    version: text(payload.version),
    titleFr: text(payload.titleFr),
    titleBn: text(payload.titleBn),
    titleEn: text(payload.titleEn),
    titleAr: text(payload.titleAr),
    bodyFr: text(payload.bodyFr),
    bodyBn: text(payload.bodyBn),
    bodyEn: text(payload.bodyEn),
    bodyAr: text(payload.bodyAr),
  };
  const valid =
    data.version.length > 0 &&
    data.version.length <= MAX_VERSION &&
    data.titleFr.length > 0 &&
    data.titleFr.length <= MAX_TITLE &&
    data.bodyFr.length > 0 &&
    data.bodyFr.length <= MAX_BODY &&
    [data.titleBn, data.titleEn, data.titleAr].every((value) => value.length <= MAX_TITLE) &&
    [data.bodyBn, data.bodyEn, data.bodyAr].every((value) => value.length <= MAX_BODY);
  return { valid, data };
}

export async function createChangelog(payload: ChangelogPayload) {
  const t = await getRequestT();
  const { valid, data } = parsePayload(payload);
  if (!valid) throw new Error(t("error.changelogInvalid"));
  return prisma.changelog.create({ data, select: { id: true } });
}

export async function updateChangelog(id: string, payload: ChangelogPayload) {
  const t = await getRequestT();
  const existing = await prisma.changelog.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new Error(t("error.changelogNotFound"));
  const { valid, data } = parsePayload(payload);
  if (!valid) throw new Error(t("error.changelogInvalid"));
  return prisma.changelog.update({ where: { id }, data, select: { id: true } });
}

export async function deleteChangelog(id: string) {
  const t = await getRequestT();
  const existing = await prisma.changelog.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new Error(t("error.changelogNotFound"));
  await prisma.changelog.delete({ where: { id } });
  return true;
}
