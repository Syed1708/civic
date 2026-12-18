import "server-only";
import { prisma } from "@civic/db";
import { isRichTextEmpty, MODULE_ICONS } from "@/lib/admin-content-shared";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { getRequestT } from "@/lib/server-i18n";

export type TrMap = Record<"fr" | "bn" | "en" | "ar" | "ps", string>;

export interface ModulePayload {
  code?: string;
  order?: number;
  icon?: string | null;
  color?: string | null;
  isPremium?: boolean;
  label?: Partial<TrMap>;
  description?: Partial<TrMap>;
  examTypeIds?: string[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function labelColumns(label?: Partial<TrMap>) {
  if (!label) return {};
  return {
    labelFr: text(label.fr),
    labelBn: text(label.bn),
    labelEn: text(label.en),
    labelAr: text(label.ar),
  };
}

function descriptionColumns(description?: Partial<TrMap>) {
  if (!description) return {};
  return {
    descriptionFr: text(description.fr) || null,
    descriptionBn: text(description.bn) || null,
    descriptionEn: text(description.en) || null,
    descriptionAr: text(description.ar) || null,
  };
}

export async function validateModule(
  payload: ModulePayload,
  mode: "create" | "edit",
): Promise<string | null> {
  const t = await getRequestT();
  if (mode === "create") {
    const code = text(payload.code);
    if (!code) return t("error.moduleCodeRequired");
    if (!SLUG.test(code)) {
      return t("error.moduleCodeFormat");
    }
  }
  if (!text(payload.label?.fr)) return t("admin.frenchLabelRequired");
  if (payload.order != null && (!Number.isInteger(payload.order) || payload.order < 0)) {
    return t("error.orderPositive");
  }
  if (payload.icon && !MODULE_ICONS.includes(payload.icon as (typeof MODULE_ICONS)[number])) {
    return t("error.unknownIcon");
  }
  if (payload.color && !HEX.test(payload.color)) {
    return t("error.colorFormat");
  }
  if (payload.isPremium !== undefined && typeof payload.isPremium !== "boolean") {
    return t("error.booleanSetting");
  }
  return null;
}

export async function createModule(payload: ModulePayload) {
  const t = await getRequestT();
  const code = text(payload.code);

  const existing = await prisma.module.findUnique({ where: { code } });
  if (existing) throw new Error(t("error.moduleCodeExists"));

  const last = await prisma.module.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });

  const label = payload.label ?? {};
  const description = payload.description ?? {};

  return prisma.module.create({
    data: {
      code,
      order: payload.order ?? (last ? last.order + 1 : 0),
      icon: payload.icon || null,
      color: payload.color || null,
      isPremium: Boolean(payload.isPremium),
      labelFr: text(label.fr),
      labelBn: text(label.bn),
      labelEn: text(label.en),
      labelAr: text(label.ar),
      descriptionFr: text(description.fr) || null,
      descriptionBn: text(description.bn) || null,
      descriptionEn: text(description.en) || null,
      descriptionAr: text(description.ar) || null,
      ...(payload.examTypeIds?.length
        ? { examTypes: { create: payload.examTypeIds.map((examTypeId) => ({ examTypeId })) } }
        : {}),
    },
  });
}

export async function updateModule(id: string, payload: ModulePayload) {
  const t = await getRequestT();
  const existing = await prisma.module.findUnique({ where: { id } });
  if (!existing) throw new Error(t("error.moduleNotFound"));

  const data = {
    ...(payload.order != null ? { order: payload.order } : {}),
    ...(payload.icon !== undefined ? { icon: payload.icon || null } : {}),
    ...(payload.color !== undefined ? { color: payload.color || null } : {}),
    ...(payload.isPremium !== undefined ? { isPremium: payload.isPremium } : {}),
    ...labelColumns(payload.label),
    ...descriptionColumns(payload.description),
  };

  return prisma.$transaction(async (tx) => {
    if (payload.examTypeIds) {
      await tx.moduleExamType.deleteMany({ where: { moduleId: id } });
      if (payload.examTypeIds.length > 0) {
        await tx.moduleExamType.createMany({
          data: payload.examTypeIds.map((examTypeId) => ({ moduleId: id, examTypeId })),
        });
      }
    }
    return tx.module.update({ where: { id }, data });
  });
}

export async function deleteModule(id: string) {
  const t = await getRequestT();
  const mod = await prisma.module.findUnique({
    where: { id },
    include: { _count: { select: { submodules: true } } },
  });
  if (!mod) throw new Error(t("error.moduleNotFound"));
  if (mod._count.submodules > 0) {
    throw new Error(t("error.moduleHasSubmodules"));
  }
  await prisma.module.delete({ where: { id } });
}

export async function reorderModule(id: string, direction: "up" | "down") {
  const t = await getRequestT();
  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  const index = modules.findIndex((mod) => mod.id === id);
  if (index === -1) throw new Error(t("error.moduleNotFound"));

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= modules.length) return false;

  const reordered = [...modules];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  await prisma.$transaction(
    reordered.map((mod, position) =>
      prisma.module.update({ where: { id: mod.id }, data: { order: position } }),
    ),
  );
  return true;
}

export interface SubmodulePayload {
  moduleId?: string;
  code?: string;
  order?: number;
  examQuota?: number;
  label?: Partial<TrMap>;
  description?: string | null;
}

export async function validateSubmodule(
  payload: SubmodulePayload,
  mode: "create" | "edit",
): Promise<string | null> {
  const t = await getRequestT();
  if (mode === "create") {
    if (!text(payload.moduleId)) return t("error.parentModuleRequired");
    const code = text(payload.code);
    if (!code) return t("error.submoduleCodeRequired");
    if (!SLUG.test(code)) {
      return t("error.submoduleCodeFormat");
    }
  }
  if (!text(payload.label?.fr)) return t("admin.frenchLabelRequired");
  if (payload.order != null && (!Number.isInteger(payload.order) || payload.order < 0)) {
    return t("error.orderPositive");
  }
  if (payload.examQuota != null && (!Number.isInteger(payload.examQuota) || payload.examQuota < 0)) {
    return t("error.examQuotaPositive");
  }
  return null;
}

export async function createSubmodule(payload: SubmodulePayload) {
  const t = await getRequestT();
  const moduleId = text(payload.moduleId);
  const code = text(payload.code);

  const parent = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!parent) throw new Error(t("error.parentModuleNotFound"));

  const existing = await prisma.submodule.findUnique({ where: { code } });
  if (existing) throw new Error(t("error.submoduleCodeExists"));

  const last = await prisma.submodule.findFirst({
    where: { moduleId },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  const label = payload.label ?? {};

  return prisma.submodule.create({
    data: {
      moduleId,
      code,
      order: payload.order ?? (last ? last.order + 1 : 0),
      examQuota: payload.examQuota ?? 0,
      labelFr: text(label.fr),
      labelBn: text(label.bn),
      labelEn: text(label.en),
      labelAr: text(label.ar),
      description: text(payload.description) || null,
    },
  });
}

export async function updateSubmodule(id: string, payload: SubmodulePayload) {
  const t = await getRequestT();
  const existing = await prisma.submodule.findUnique({ where: { id } });
  if (!existing) throw new Error(t("error.submoduleNotFound"));

  const data = {
    ...(payload.order != null ? { order: payload.order } : {}),
    ...(payload.examQuota != null ? { examQuota: payload.examQuota } : {}),
    ...(payload.description !== undefined
      ? { description: text(payload.description) || null }
      : {}),
    ...labelColumns(payload.label),
  };

  return prisma.submodule.update({ where: { id }, data });
}

export async function deleteSubmodule(id: string) {
  const t = await getRequestT();
  const sub = await prisma.submodule.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!sub) throw new Error(t("error.submoduleNotFound"));
  if (sub._count.questions > 0) {
    throw new Error(t("error.submoduleHasQuestions"));
  }
  await prisma.submodule.delete({ where: { id } });
}

export async function reorderSubmodule(id: string, direction: "up" | "down") {
  const t = await getRequestT();
  const sub = await prisma.submodule.findUnique({ where: { id }, select: { moduleId: true } });
  if (!sub) throw new Error(t("error.submoduleNotFound"));

  const siblings = await prisma.submodule.findMany({
    where: { moduleId: sub.moduleId },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  const index = siblings.findIndex((row) => row.id === id);
  if (index === -1) throw new Error(t("error.submoduleNotFound"));

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return false;

  const reordered = [...siblings];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  await prisma.$transaction(
    reordered.map((row, position) =>
      prisma.submodule.update({ where: { id: row.id }, data: { order: position } }),
    ),
  );
  return true;
}

export interface TheoryPayload {
  submoduleId?: string;
  status?: "DRAFT" | "REVIEW" | "PUBLISHED" | "RETIRED";
  title?: Partial<TrMap>;
  body?: Partial<TrMap>;
  readingMinutes?: number | null;
}

const CONTENT_STATUS = ["DRAFT", "REVIEW", "PUBLISHED", "RETIRED"] as const;

export async function validateTheory(
  payload: TheoryPayload,
  mode: "create" | "edit",
): Promise<string | null> {
  const t = await getRequestT();
  if (mode === "create" && !text(payload.submoduleId)) {
    return t("error.submoduleRequired");
  }
  if (payload.status && !CONTENT_STATUS.includes(payload.status)) {
    return t("error.invalidStatus");
  }
  const status = payload.status ?? "DRAFT";
  if (status !== "DRAFT" && isRichTextEmpty(payload.body?.fr)) {
    return t("admin.theoryFrenchRequired");
  }
  if (
    payload.readingMinutes != null &&
    (!Number.isInteger(payload.readingMinutes) ||
      payload.readingMinutes < 0 ||
      payload.readingMinutes > 600)
  ) {
    return t("error.readingMinutesRange");
  }
  return null;
}

export async function upsertTheory(payload: TheoryPayload) {
  const t = await getRequestT();
  const submoduleId = text(payload.submoduleId);

  const sub = await prisma.submodule.findUnique({ where: { id: submoduleId } });
  if (!sub) throw new Error(t("error.submoduleNotFound"));

  const title = payload.title ?? {};
  const body = payload.body ?? {};

  const titleColumns = {
    titleFr: text(title.fr),
    titleBn: text(title.bn) || null,
    titleEn: text(title.en) || null,
    titleAr: text(title.ar) || null,
    titlePs: text(title.ps) || null,
  };
  const bodyColumns = {
    bodyFr: sanitizeRichHtml(text(body.fr)),
    bodyBn: text(body.bn) ? sanitizeRichHtml(text(body.bn)) : null,
    bodyEn: text(body.en) ? sanitizeRichHtml(text(body.en)) : null,
    bodyAr: text(body.ar) ? sanitizeRichHtml(text(body.ar)) : null,
    bodyPs: text(body.ps) ? sanitizeRichHtml(text(body.ps)) : null,
  };
  const status = payload.status ? { status: payload.status } : {};
  const reading =
    payload.readingMinutes !== undefined ? { readingMinutes: payload.readingMinutes } : {};

  const existing = await prisma.theory.findUnique({ where: { submoduleId } });
  if (existing) {
    return prisma.theory.update({
      where: { submoduleId },
      data: {
        ...status,
        ...(payload.title ? titleColumns : {}),
        ...(payload.body ? bodyColumns : {}),
        ...reading,
      },
    });
  }

  return prisma.theory.create({
    data: { submoduleId, ...titleColumns, ...bodyColumns, ...status, ...reading },
  });
}

export async function deleteTheory(submoduleId: string) {
  await prisma.theory.deleteMany({ where: { submoduleId } });
}
