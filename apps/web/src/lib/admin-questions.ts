import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { deleteUploadByUrl } from "@/lib/uploads";

type TrMap = Partial<Record<Lang, string>>;
type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
type MediaKind = "TEXT" | "IMAGE" | "VIDEO" | "AUDIO";
type QuestionKind = "KNOWLEDGE" | "SITUATION";
type QuestionStatus = "DRAFT" | "REVIEW" | "PUBLISHED" | "RETIRED";

const POINT_MIN = 0.25;
const POINT_MAX = 10;
const POINT_STEP = 0.25;

export interface QuestionMediaPayload {
  kind?: MediaKind;
  url?: string;
  mimeType?: string | null;
  text?: TrMap;
  alt?: TrMap;
}

export interface QuestionPayload {
  kind?: QuestionKind;
  type?: QuestionType;
  status?: string;
  submoduleId?: string;
  groupId?: string;
  points?: number;
  pointsAuto?: boolean;
  text?: TrMap;
  explanation?: TrMap;
  options?: { isCorrect?: boolean; text?: TrMap }[];
  media?: QuestionMediaPayload[];
}

export interface QuestionGroupPayload {
  submoduleId: string;
  kind: QuestionKind;
  status: QuestionStatus;
  groupId?: string;
  questions: QuestionPayload[];
}

function trimmed(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

function textColumns(map: TrMap | undefined) {
  return {
    textFr: map?.fr?.trim() ?? "",
    textBn: trimmed(map?.bn),
    textEn: trimmed(map?.en),
    textAr: trimmed(map?.ar),
    textPs: trimmed(map?.ps),
  };
}

function partTextColumns(map: TrMap | undefined) {
  return {
    textFr: trimmed(map?.fr),
    textBn: trimmed(map?.bn),
    textEn: trimmed(map?.en),
    textAr: trimmed(map?.ar),
    textPs: trimmed(map?.ps),
  };
}

function explanationColumns(map: TrMap | undefined) {
  return {
    explanationFr: trimmed(map?.fr),
    explanationBn: trimmed(map?.bn),
    explanationEn: trimmed(map?.en),
    explanationAr: trimmed(map?.ar),
    explanationPs: trimmed(map?.ps),
  };
}

function altColumns(map: TrMap | undefined) {
  return {
    altFr: trimmed(map?.fr),
    altBn: trimmed(map?.bn),
    altEn: trimmed(map?.en),
    altAr: trimmed(map?.ar),
    altPs: trimmed(map?.ps),
  };
}

function partKind(payload: QuestionMediaPayload): MediaKind {
  if (payload.kind) return payload.kind;
  if (!payload.url?.trim() && payload.text?.fr?.trim()) return "TEXT";
  const mime = payload.mimeType ?? "";
  if (mime.startsWith("video/")) return "VIDEO";
  if (mime.startsWith("audio/")) return "AUDIO";
  return "IMAGE";
}

function normalizePoints(points: number | undefined): number | null {
  const value = points ?? 1;
  if (!Number.isFinite(value) || value < POINT_MIN || value > POINT_MAX) return null;
  const steps = value / POINT_STEP;
  if (Math.abs(steps - Math.round(steps)) > 1e-9) return null;
  return Math.round(value * 100) / 100;
}

export function validatePayload(payload: QuestionPayload): string | null {
  if (!payload.submoduleId) return "submoduleId required";
  if (!payload.text?.fr?.trim()) return "French question text required";

  const type = payload.type ?? "SINGLE_CHOICE";
  if (type !== "SINGLE_CHOICE" && type !== "MULTIPLE_CHOICE") return "Invalid question type";

  if (normalizePoints(payload.points) === null) {
    return "Points must be between 0.25 and 10 in 0.25 steps";
  }

  if (!Array.isArray(payload.options) || payload.options.length < 2) {
    return "At least two options are required";
  }
  if (!payload.options.every((option) => option.text?.fr?.trim())) {
    return "Every option needs French text";
  }

  const correct = payload.options.filter((option) => option.isCorrect).length;
  if (type === "SINGLE_CHOICE" && correct !== 1) {
    return "Exactly one option must be correct";
  }
  if (type === "MULTIPLE_CHOICE" && correct < 2) {
    return "At least two options must be correct";
  }

  for (const part of payload.media ?? []) {
    const kind = partKind(part);
    if (kind === "TEXT") {
      if (!part.text?.fr?.trim()) return "Every text part needs French text";
    } else if (!part.url?.trim()) {
      return "Every media part needs a URL";
    }
    if (
      part.kind !== undefined &&
      part.kind !== "TEXT" &&
      part.kind !== "IMAGE" &&
      part.kind !== "VIDEO" &&
      part.kind !== "AUDIO"
    ) {
      return "Invalid part kind";
    }
  }

  return null;
}

function partData(part: QuestionMediaPayload, index: number) {
  const kind = partKind(part);
  return {
    kind,
    url: kind === "TEXT" ? null : part.url!.trim(),
    mimeType: kind === "TEXT" ? null : trimmed(part.mimeType),
    position: index,
    ...partTextColumns(part.text),
    ...altColumns(part.alt),
  };
}

function questionData(payload: QuestionPayload) {
  return {
    kind: payload.kind ?? "KNOWLEDGE",
    type: payload.type ?? "SINGLE_CHOICE",
    status: (payload.status as QuestionStatus) ?? "PUBLISHED",
    points: normalizePoints(payload.points) ?? 1,
    pointsAuto: payload.pointsAuto ?? true,
    groupId: payload.groupId ?? null,
    ...textColumns(payload.text),
    ...explanationColumns(payload.explanation),
    submodules: { create: [{ submoduleId: payload.submoduleId! }] },
    options: {
      create: (payload.options ?? []).map((option, index) => ({
        ord: index + 1,
        isCorrect: Boolean(option.isCorrect),
        ...textColumns(option.text),
      })),
    },
    media: {
      create: (payload.media ?? []).map((part, index) => partData(part, index)),
    },
  };
}

export async function createQuestion(payload: QuestionPayload) {
  const groupId = payload.groupId ?? randomUUID();
  const question = await prisma.question.create({
    data: questionData({ ...payload, groupId }),
  });
  await rebalanceGroup(groupId);
  return question;
}

export async function createQuestionGroup(group: QuestionGroupPayload): Promise<string[]> {
  if (!group.submoduleId) throw new Error("submoduleId required");
  if (!Array.isArray(group.questions) || group.questions.length === 0) {
    throw new Error("At least one question is required");
  }

  const groupId = group.groupId ?? randomUUID();
  const questions = group.questions.map((question) => ({
    ...question,
    kind: group.kind,
    status: group.status,
    submoduleId: group.submoduleId,
    groupId,
  }));

  for (const question of questions) {
    const problem = validatePayload(question);
    if (problem) throw new Error(problem);
  }

  const ids = await prisma.$transaction(async (tx) => {
    const created: string[] = [];
    for (const payload of questions) {
      const question = await tx.question.create({ data: questionData(payload) });
      created.push(question.id);
    }
    return created;
  });

  await rebalanceGroup(groupId);
  return ids;
}

/**
 * Questions created in the same batch share a groupId. Exactly two
 * auto-assigned questions split the batch mark in half; a lone auto question
 * returns to 1 point. Manual points and batches of 3+ are left untouched.
 */
async function rebalanceGroup(groupId: string) {
  const rows = await prisma.question.findMany({
    where: { groupId },
    select: { id: true, points: true, pointsAuto: true },
  });

  if (rows.length === 1 && rows[0].pointsAuto && rows[0].points !== 1) {
    await prisma.question.update({ where: { id: rows[0].id }, data: { points: 1 } });
  } else if (
    rows.length === 2 &&
    rows.every((row) => row.pointsAuto) &&
    rows.some((row) => row.points !== 0.5)
  ) {
    await prisma.question.updateMany({
      where: { id: { in: rows.map((row) => row.id) } },
      data: { points: 0.5 },
    });
  }
}

export async function updateQuestion(id: string, payload: QuestionPayload) {
  const beforeMedia = await prisma.questionMedia.findMany({
    where: { questionId: id, url: { not: null } },
    select: { url: true },
  });
  const beforeGroup = await prisma.question.findUnique({
    where: { id },
    select: { groupId: true },
  });

  const question = await prisma.$transaction(async (tx) => {
    await tx.question.update({
      where: { id },
      data: {
        ...(payload.kind ? { kind: payload.kind } : {}),
        ...(payload.type ? { type: payload.type } : {}),
        ...(payload.status ? { status: payload.status as QuestionStatus } : {}),
        ...(payload.points !== undefined
          ? { points: normalizePoints(payload.points) ?? 1 }
          : {}),
        ...(payload.pointsAuto !== undefined ? { pointsAuto: payload.pointsAuto } : {}),
        ...(payload.groupId !== undefined ? { groupId: payload.groupId } : {}),
        ...(payload.text !== undefined ? textColumns(payload.text) : {}),
        ...(payload.explanation !== undefined ? explanationColumns(payload.explanation) : {}),
        version: { increment: 1 },
      },
    });

    await tx.questionSubmodule.deleteMany({ where: { questionId: id } });
    await tx.questionSubmodule.create({
      data: { questionId: id, submoduleId: payload.submoduleId! },
    });

    await tx.option.deleteMany({ where: { questionId: id } });
    for (const [index, option] of (payload.options ?? []).entries()) {
      await tx.option.create({
        data: {
          questionId: id,
          ord: index + 1,
          isCorrect: Boolean(option.isCorrect),
          ...textColumns(option.text),
        },
      });
    }

    await tx.questionMedia.deleteMany({ where: { questionId: id } });
    for (const [index, part] of (payload.media ?? []).entries()) {
      await tx.questionMedia.create({ data: { questionId: id, ...partData(part, index) } });
    }

    return tx.question.findUnique({ where: { id } });
  });

  const keep = new Set(
    (payload.media ?? [])
      .filter((part) => partKind(part) !== "TEXT")
      .map((part) => part.url?.trim())
      .filter(Boolean),
  );
  await pruneUploads(beforeMedia.map((row) => row.url!).filter((url) => !keep.has(url)));

  const nextGroupId = payload.groupId ?? beforeGroup?.groupId ?? null;
  if (beforeGroup?.groupId && beforeGroup.groupId !== nextGroupId) {
    await rebalanceGroup(beforeGroup.groupId);
  }
  if (nextGroupId) await rebalanceGroup(nextGroupId);

  return question;
}

export async function deleteQuestion(id: string) {
  const usedInAttempt = await prisma.attemptQuestion.count({ where: { questionId: id } });
  if (usedInAttempt > 0) {
    throw new Error(
      "Cette question fait partie d'un examen passé — retirez-la plutôt que de la supprimer.",
    );
  }

  const usedInMockTest = await prisma.mockTestQuestion.count({ where: { questionId: id } });
  if (usedInMockTest > 0) {
    throw new Error(
      "Cette question fait partie d'un examen blanc — régénérez ou supprimez l'examen blanc avant de la supprimer.",
    );
  }

  const beforeGroup = await prisma.question.findUnique({
    where: { id },
    select: { groupId: true },
  });
  const files = await prisma.questionMedia.findMany({
    where: { questionId: id, url: { not: null } },
    select: { url: true },
  });

  await prisma.question.delete({ where: { id } });
  await pruneUploads(files.map((row) => row.url!));

  if (beforeGroup?.groupId) await rebalanceGroup(beforeGroup.groupId);
}

/** Delete uploaded files no longer referenced by any question part. */
async function pruneUploads(urls: string[]) {
  for (const url of new Set(urls)) {
    if (!url) continue;
    const refs = await prisma.questionMedia.count({ where: { url } });
    if (refs === 0) await deleteUploadByUrl(url);
  }
}
