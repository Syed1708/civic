import "server-only";
import { prisma } from "@civic/db";
import { isRichTextEmpty, MODULE_ICONS } from "@/lib/admin-content-shared";
import { sanitizeRichHtml } from "@/lib/sanitize";

export type TrMap = Record<"fr" | "bn" | "en" | "ar" | "ps", string>;

export interface ModulePayload {
  code?: string;
  order?: number;
  icon?: string | null;
  color?: string | null;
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

export function validateModule(payload: ModulePayload, mode: "create" | "edit"): string | null {
  if (mode === "create") {
    const code = text(payload.code);
    if (!code) return "Le code du module est requis.";
    if (!SLUG.test(code)) {
      return "Le code doit être en minuscules, chiffres et tirets (ex. « droits-devoirs »).";
    }
  }
  if (!text(payload.label?.fr)) return "Le libellé en français est requis.";
  if (payload.order != null && (!Number.isInteger(payload.order) || payload.order < 0)) {
    return "L'ordre doit être un nombre entier positif.";
  }
  if (payload.icon && !MODULE_ICONS.includes(payload.icon as (typeof MODULE_ICONS)[number])) {
    return "Icône inconnue.";
  }
  if (payload.color && !HEX.test(payload.color)) {
    return "La couleur doit être au format #rrggbb.";
  }
  return null;
}

export async function createModule(payload: ModulePayload) {
  const code = text(payload.code);

  const existing = await prisma.module.findUnique({ where: { code } });
  if (existing) throw new Error("Un module avec ce code existe déjà.");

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
  const existing = await prisma.module.findUnique({ where: { id } });
  if (!existing) throw new Error("Module introuvable.");

  const data = {
    ...(payload.order != null ? { order: payload.order } : {}),
    ...(payload.icon !== undefined ? { icon: payload.icon || null } : {}),
    ...(payload.color !== undefined ? { color: payload.color || null } : {}),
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
  const mod = await prisma.module.findUnique({
    where: { id },
    include: { _count: { select: { submodules: true } } },
  });
  if (!mod) throw new Error("Module introuvable.");
  if (mod._count.submodules > 0) {
    throw new Error(
      "Ce module contient des sous-modules. Supprimez-les d'abord avant de supprimer le module.",
    );
  }
  await prisma.module.delete({ where: { id } });
}

export async function reorderModule(id: string, direction: "up" | "down") {
  const modules = await prisma.module.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  const index = modules.findIndex((mod) => mod.id === id);
  if (index === -1) throw new Error("Module introuvable.");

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

export function validateSubmodule(
  payload: SubmodulePayload,
  mode: "create" | "edit",
): string | null {
  if (mode === "create") {
    if (!text(payload.moduleId)) return "Le module parent est requis.";
    const code = text(payload.code);
    if (!code) return "Le code du sous-module est requis.";
    if (!SLUG.test(code)) {
      return "Le code doit être en minuscules, chiffres et tirets (ex. « droits-situations »).";
    }
  }
  if (!text(payload.label?.fr)) return "Le libellé en français est requis.";
  if (payload.order != null && (!Number.isInteger(payload.order) || payload.order < 0)) {
    return "L'ordre doit être un nombre entier positif.";
  }
  if (payload.examQuota != null && (!Number.isInteger(payload.examQuota) || payload.examQuota < 0)) {
    return "Le quota d'examen doit être un nombre entier positif.";
  }
  return null;
}

export async function createSubmodule(payload: SubmodulePayload) {
  const moduleId = text(payload.moduleId);
  const code = text(payload.code);

  const parent = await prisma.module.findUnique({ where: { id: moduleId } });
  if (!parent) throw new Error("Module parent introuvable.");

  const existing = await prisma.submodule.findUnique({ where: { code } });
  if (existing) throw new Error("Un sous-module avec ce code existe déjà.");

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
  const existing = await prisma.submodule.findUnique({ where: { id } });
  if (!existing) throw new Error("Sous-module introuvable.");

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
  const sub = await prisma.submodule.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!sub) throw new Error("Sous-module introuvable.");
  if (sub._count.questions > 0) {
    throw new Error(
      "Ce sous-module contient des questions. Supprimez ou déplacez-les d'abord.",
    );
  }
  await prisma.submodule.delete({ where: { id } });
}

export async function reorderSubmodule(id: string, direction: "up" | "down") {
  const sub = await prisma.submodule.findUnique({ where: { id }, select: { moduleId: true } });
  if (!sub) throw new Error("Sous-module introuvable.");

  const siblings = await prisma.submodule.findMany({
    where: { moduleId: sub.moduleId },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  const index = siblings.findIndex((row) => row.id === id);
  if (index === -1) throw new Error("Sous-module introuvable.");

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

export function validateTheory(
  payload: TheoryPayload,
  mode: "create" | "edit",
): string | null {
  if (mode === "create" && !text(payload.submoduleId)) {
    return "Le sous-module est requis.";
  }
  if (payload.status && !CONTENT_STATUS.includes(payload.status)) {
    return "Statut invalide.";
  }
  const status = payload.status ?? "DRAFT";
  if (status !== "DRAFT" && isRichTextEmpty(payload.body?.fr)) {
    return "Le contenu en français est requis avant de passer en revue ou de publier.";
  }
  if (
    payload.readingMinutes != null &&
    (!Number.isInteger(payload.readingMinutes) ||
      payload.readingMinutes < 0 ||
      payload.readingMinutes > 600)
  ) {
    return "La durée de lecture doit être comprise entre 0 et 600 minutes.";
  }
  return null;
}

export async function upsertTheory(payload: TheoryPayload) {
  const submoduleId = text(payload.submoduleId);

  const sub = await prisma.submodule.findUnique({ where: { id: submoduleId } });
  if (!sub) throw new Error("Sous-module introuvable.");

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
