"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Info,
  Layers,
  Loader2,
  Music,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
  Video as VideoIcon,
} from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { cn, formatPoints } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";
import type { TranslationKey } from "@civic/i18n";

const LANGS: Lang[] = ["fr", "bn", "en", "ar", "ps"];

type TrMap = Record<Lang, string>;
type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
type MediaKind = "TEXT" | "IMAGE" | "VIDEO" | "AUDIO";

const emptyTr = (): TrMap => ({ fr: "", bn: "", en: "", ar: "", ps: "" });

function uid(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "svg", "avif", "bmp"]);
const VIDEO_EXT = new Set(["mp4", "webm", "ogv", "ogm", "mov", "m4v", "mkv"]);
const AUDIO_EXT = new Set(["mp3", "m4a", "wav", "ogg", "oga", "weba", "aac", "flac", "opus"]);

/** Best-effort media type from the mime type or the URL extension; null when unknown. */
function detectKind(url: string, mimeType?: string): MediaKind | null {
  const mime = (mimeType ?? "").toLowerCase();
  if (mime.startsWith("video/")) return "VIDEO";
  if (mime.startsWith("audio/")) return "AUDIO";
  if (mime.startsWith("image/")) return "IMAGE";

  const clean = url.split(/[?#]/)[0];
  const ext = clean.includes(".") ? clean.split(".").pop()!.toLowerCase() : "";
  if (!ext) return null;
  if (VIDEO_EXT.has(ext)) return "VIDEO";
  if (AUDIO_EXT.has(ext)) return "AUDIO";
  if (IMAGE_EXT.has(ext)) return "IMAGE";
  return null;
}

const POINT_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5, 10];

function formatPointLabel(value: number): string {
  return formatPoints(value).replace(".", ",");
}

function contentLabel(kind: MediaKind, t: (key: TranslationKey) => string): string {
  return t(
    kind === "IMAGE"
      ? "media.image"
      : kind === "AUDIO"
        ? "media.audio"
        : kind === "VIDEO"
          ? "media.video"
          : "media.text",
  );
}

function pointOptionsFor(value: number): number[] {
  return POINT_OPTIONS.includes(value)
    ? POINT_OPTIONS
    : [...POINT_OPTIONS, value].sort((a, b) => a - b);
}

interface OptionDraft {
  id: string;
  correct: boolean;
  text: TrMap;
}

interface MediaDraft {
  kind: MediaKind;
  url: string;
  mimeType: string;
  text: TrMap;
  alt: TrMap;
}

interface BlockDraft {
  id: string;
  questionId?: string;
  type: QuestionType;
  mediaKind: MediaKind;
  text: TrMap;
  explanation: TrMap;
  options: OptionDraft[];
  mediaUrl: string;
  mediaMimeType: string;
  mediaAlt: TrMap;
  points: number;
  pointsTouched: boolean;
  legacyMedia: MediaDraft[];
}

interface InitialQuestion {
  questionId?: string;
  kind: "KNOWLEDGE" | "SITUATION";
  type: QuestionType;
  status: string;
  submoduleId: string;
  text: TrMap;
  explanation: TrMap;
  options: { ord: number; isCorrect: boolean; text: TrMap }[];
  points?: number;
  pointsAuto?: boolean;
  mediaType?: MediaKind;
  mediaUrl?: string;
  mediaMimeType?: string | null;
  mediaAlt?: TrMap;
  legacyMedia?: MediaDraft[];
}

export interface QuestionEditorProps {
  submodules: { id: string; code: string; label: string; moduleCode: string }[];
  initialModuleCode?: string;
  mode?: "create" | "edit";
  questionId?: string;
  groupId?: string | null;
  initialBlocks?: InitialQuestion[];
}

function optionsFor(blockId: string): OptionDraft[] {
  return [
    { id: `${blockId}-a`, correct: true, text: emptyTr() },
    { id: `${blockId}-b`, correct: false, text: emptyTr() },
  ];
}

function blankBlock(seed?: { type: QuestionType; mediaKind: MediaKind }, id = uid("q")): BlockDraft {
  return {
    id,
    type: seed?.type ?? "SINGLE_CHOICE",
    mediaKind: seed?.mediaKind ?? "TEXT",
    text: emptyTr(),
    explanation: emptyTr(),
    options: optionsFor(id),
    mediaUrl: "",
    mediaMimeType: "",
    mediaAlt: emptyTr(),
    points: 1,
    pointsTouched: false,
    legacyMedia: [],
  };
}

function blockFromInitial(initial: InitialQuestion | undefined, questionId?: string): BlockDraft {
  if (!initial) return blankBlock();

  const id = questionId ?? uid("q");

  return {
    id,
    questionId,
    type: initial.type,
    mediaKind: initial.mediaType ?? "TEXT",
    text: initial.text,
    explanation: initial.explanation,
    options: initial.options.map((option, index) => ({
      id: `${id}-o${index}`,
      correct: option.isCorrect,
      text: option.text,
    })),
    mediaUrl: initial.mediaUrl ?? "",
    mediaMimeType: initial.mediaMimeType ?? "",
    mediaAlt: initial.mediaAlt ?? emptyTr(),
    points: initial.points ?? 1,
    pointsTouched: initial.pointsAuto === false,
    legacyMedia: initial.legacyMedia ?? [],
  };
}

export function QuestionEditor({
  submodules,
  initialModuleCode,
  mode = "create",
  questionId,
  groupId,
  initialBlocks,
}: QuestionEditorProps) {
  const { t } = useLang();
  const router = useRouter();
  const [activeLang, setActiveLang] = useState<Lang>("fr");
  const [kind, setKind] = useState<"KNOWLEDGE" | "SITUATION">(
    initialBlocks?.[0]?.kind ?? "KNOWLEDGE",
  );
  const [status, setStatus] = useState<string>(initialBlocks?.[0]?.status ?? "PUBLISHED");
  const [submoduleId, setSubmoduleId] = useState(
    initialBlocks?.[0]?.submoduleId ??
      submodules.find((s) => s.moduleCode === initialModuleCode)?.id ??
      submodules[0]?.id ??
      "",
  );
  const [blocks, setBlocks] = useState<BlockDraft[]>(() => {
    if (mode === "edit" && initialBlocks?.length) {
      return initialBlocks.map((item) => blockFromInitial(item, item.questionId));
    }
    return [blockFromInitial(undefined)];
  });
  const [batchId] = useState(() => groupId ?? uid("g"));
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupSize = blocks.length;
  const pointsFor = (block: BlockDraft) => {
    if (block.pointsTouched) return block.points;
    if (groupSize === 1) return 1;
    if (groupSize === 2) return 0.5;
    return block.points;
  };

  const canSave =
    submoduleId.length > 0 &&
    blocks.every((block) => {
      const correctCount = block.options.filter((option) => option.correct).length;
      const correctOk =
        block.type === "SINGLE_CHOICE" ? correctCount === 1 : correctCount >= 2;
      return (
        block.text.fr.trim().length > 0 &&
        block.options.length >= 2 &&
        correctOk &&
        block.options.every((option) => option.text.fr.trim().length > 0) &&
        (block.mediaKind === "TEXT" || block.mediaUrl.trim().length > 0) &&
        pointsFor(block) >= 0.25 &&
        pointsFor(block) <= 10
      );
    });

  function updateBlock(id: string, updater: (block: BlockDraft) => BlockDraft) {
    setBlocks((prev) => prev.map((block) => (block.id === id ? updater(block) : block)));
  }

  function changeType(id: string, next: QuestionType) {
    updateBlock(id, (block) => {
      if (next === "SINGLE_CHOICE") {
        const firstCorrect = block.options.find((option) => option.correct)?.id;
        return {
          ...block,
          type: next,
          options: block.options.map((option) => ({
            ...option,
            correct: option.id === firstCorrect,
          })),
        };
      }
      return { ...block, type: next };
    });
  }

  function setOptionCorrect(blockId: string, optionId: string) {
    updateBlock(blockId, (block) => {
      if (block.type === "SINGLE_CHOICE") {
        return {
          ...block,
          options: block.options.map((option) => ({
            ...option,
            correct: option.id === optionId,
          })),
        };
      }
      return {
        ...block,
        options: block.options.map((option) =>
          option.id === optionId ? { ...option, correct: !option.correct } : option,
        ),
      };
    });
  }

  function updateOption(blockId: string, optionId: string, lang: Lang, value: string) {
    updateBlock(blockId, (block) => ({
      ...block,
      options: block.options.map((option) =>
        option.id === optionId ? { ...option, text: { ...option.text, [lang]: value } } : option,
      ),
    }));
  }

  function addOption(blockId: string) {
    updateBlock(blockId, (block) => ({
      ...block,
      options: [...block.options, { id: uid("o"), correct: false, text: emptyTr() }],
    }));
  }

  function removeOption(blockId: string, optionId: string) {
    updateBlock(blockId, (block) =>
      block.options.length <= 2
        ? block
        : { ...block, options: block.options.filter((option) => option.id !== optionId) },
    );
  }

  function setPoints(blockId: string, value: number) {
    updateBlock(blockId, (block) => ({ ...block, points: value, pointsTouched: true }));
  }

  function updateMediaKind(blockId: string, mediaKind: MediaKind) {
    updateBlock(blockId, (block) => ({ ...block, mediaKind }));
  }

  function updateMediaUrl(blockId: string, url: string) {
    updateBlock(blockId, (block) => {
      const detected = detectKind(url, block.mediaMimeType);
      return { ...block, mediaUrl: url, mediaKind: detected ?? block.mediaKind };
    });
  }

  function updateMediaAlt(blockId: string, lang: Lang, value: string) {
    updateBlock(blockId, (block) => ({
      ...block,
      mediaAlt: { ...block.mediaAlt, [lang]: value },
    }));
  }

  async function uploadFile(blockId: string, file: File) {
    setUploadingId(blockId);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body: form });
      const data = (await response.json()) as {
        url?: string;
        kind?: "image" | "video" | "audio";
        mimeType?: string;
        error?: string;
      };
      if (!response.ok || !data.url || !data.kind) {
        throw new Error(localizeApiError(data.error, t) || t("admin.uploadFailed"));
      }
      const mediaKind: MediaKind =
        data.kind === "video" ? "VIDEO" : data.kind === "audio" ? "AUDIO" : "IMAGE";
      updateBlock(blockId, (block) => ({
        ...block,
        mediaKind,
        mediaUrl: data.url!,
        mediaMimeType: data.mimeType ?? "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.uploadFailed"));
    } finally {
      setUploadingId(null);
    }
  }

  function addBlock() {
    setBlocks((prev) => {
      const currentSize = prev.length;
      const snapshot = prev.map((block) => ({
        ...block,
        points: block.pointsTouched
          ? block.points
          : currentSize === 2
            ? 0.5
            : currentSize === 1
              ? 1
              : block.points,
      }));
      const last = snapshot[snapshot.length - 1];
      return [...snapshot, blankBlock({ type: last.type, mediaKind: last.mediaKind })];
    });
  }

  function removeBlock(id: string) {
    setBlocks((prev) => {
      const target = prev.find((block) => block.id === id);
      if (!target || target.questionId || prev.length <= 1) return prev;
      return prev.filter((block) => block.id !== id);
    });
  }

  async function deleteBlock(block: BlockDraft) {
    if (!block.questionId) {
      removeBlock(block.id);
      return;
    }

    if (!window.confirm(t("admin.confirmDeleteQuestion"))) return;

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/questions/${block.questionId}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(localizeApiError(data.error, t) || t("admin.deleteFailed"));
      }

      if (block.questionId === questionId) {
        const next = blocks.find(
          (item) => item.id !== block.id && item.questionId,
        );
        if (next?.questionId) {
          router.push(`/admin/questions/${next.questionId}`);
          router.refresh();
          return;
        }
        router.push("/admin/questions");
        router.refresh();
        return;
      }

      setBlocks((prev) => prev.filter((item) => item.id !== block.id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  function blockPayload(block: BlockDraft) {
    return {
      kind,
      type: block.type,
      status,
      submoduleId,
      groupId: batchId,
      points: pointsFor(block),
      pointsAuto: !block.pointsTouched,
      text: block.text,
      explanation: block.explanation,
      options: block.options.map((option) => ({
        isCorrect: option.correct,
        text: option.text,
      })),
      media: [
        ...(block.mediaKind === "TEXT"
          ? []
          : [
              {
                kind: block.mediaKind,
                url: block.mediaUrl.trim(),
                mimeType: block.mediaMimeType,
                alt: block.mediaAlt,
              },
            ]),
        ...block.legacyMedia,
      ],
    };
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);

    try {
      const headers = { "Content-Type": "application/json" };

      if (mode === "edit") {
        const existing = blocks.filter((block) => block.questionId);
        const added = blocks.filter((block) => !block.questionId);

        for (const block of existing) {
          const response = await fetch(`/api/admin/questions/${block.questionId}`, {
            method: "PATCH",
            headers,
            body: JSON.stringify(blockPayload(block)),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("admin.saveFailed"));
        }

        if (added.length > 0) {
          const response = await fetch("/api/admin/questions/bulk", {
            method: "POST",
            headers,
            body: JSON.stringify({
              submoduleId,
              kind,
              status,
              groupId: batchId,
              questions: added.map(blockPayload),
            }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("admin.saveFailed"));
        }
      } else {
        const response = await fetch("/api/admin/questions/bulk", {
          method: "POST",
          headers,
          body: JSON.stringify({
            submoduleId,
            kind,
            status,
            groupId: batchId,
            questions: blocks.map(blockPayload),
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("admin.saveFailed"));
      }

      router.push("/admin/questions");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  async function duplicate() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submoduleId,
          kind,
          status,
          questions: blocks.map(blockPayload),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(localizeApiError(data.error, t) || t("admin.duplicateFailed"));
      }
      router.push("/admin/questions");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  function countFilled(lang: Lang) {
    let filled = 0;
    for (const block of blocks) {
      if (block.text[lang].trim()) filled++;
      if (block.explanation[lang].trim()) filled++;
      for (const option of block.options) if (option.text[lang].trim()) filled++;
    }
    return filled;
  }

  const totalPoints = blocks.reduce((sum, block) => sum + pointsFor(block), 0);
  const langFilled = LANGS.filter((code) => countFilled(code) > 0).length;

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
            <SlidersHorizontal className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink">{t("admin.questionSettings")}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {t("admin.questionSettingsHint")}
            </p>
          </div>
        </div>

        <div className="p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                {t("admin.submodule")}
              </label>
              <select
                value={submoduleId}
                onChange={(event) => setSubmoduleId(event.target.value)}
                aria-label={t("admin.submodule")}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
              >
                {submodules.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.moduleCode} › {sub.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                {t("admin.nature")}
              </label>
              <select
                value={kind}
                onChange={(event) =>
                  setKind(event.target.value as "KNOWLEDGE" | "SITUATION")
                }
                aria-label={t("admin.nature")}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
              >
                <option value="KNOWLEDGE">{t("question.kindKnowledge")}</option>
                <option value="SITUATION">{t("question.kindSituation")}</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                {t("admin.status")}
              </label>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                aria-label={t("admin.status")}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
              >
                <option value="DRAFT">{t("status.draft")}</option>
                <option value="REVIEW">{t("status.review")}</option>
                <option value="PUBLISHED">{t("status.published")}</option>
                <option value="RETIRED">{t("status.retired")}</option>
              </select>
            </div>
          </div>

          {groupSize === 2 ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50/70 px-3 py-2.5 text-xs text-accent">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              <p>
                <span className="font-bold">{t("admin.twoPartsLabel")}</span>{" "}
                {t("admin.twoPartsNote")}
              </p>
            </div>
          ) : groupSize > 2 ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-xs text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              <p>{t("admin.threePartsNote")}</p>
            </div>
          ) : null}

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {t("admin.editingLanguage")}
              </p>
              <span className="text-[11px] font-semibold text-muted">
                {t("admin.languagesFilled", { filled: langFilled, total: LANGS.length })}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1 rounded-xl border border-line bg-surface-muted/70 p-1.5">
              {LANGS.map((code) => {
                const filled = countFilled(code);
                const active = activeLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setActiveLang(code)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "bg-surface text-accent shadow-sm ring-1 ring-accent/30"
                        : "text-ink-soft hover:bg-surface/70",
                    )}
                  >
                    {LANG_LABELS[code].native}
                    <span
                      className={cn(
                        "grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold",
                        filled > 0
                          ? "bg-brand-50 text-accent"
                          : "bg-surface-strong text-ink-soft",
                      )}
                    >
                      {filled || "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {blocks.map((block, index) => {
        const correctCount = block.options.filter((option) => option.correct).length;
        const correctOk =
          block.type === "SINGLE_CHOICE" ? correctCount === 1 : correctCount >= 2;
        const detected =
          block.mediaKind === "TEXT"
            ? null
            : detectKind(block.mediaUrl, block.mediaMimeType);
        const expected = block.type === "SINGLE_CHOICE" ? "1" : "≥ 2";

        return (
          <section key={block.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-muted/50 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-xs font-extrabold text-accent ring-1 ring-line">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    {t("admin.partTitle", { number: index + 1 })}
                  </h2>
                  <p className="text-[11px] text-muted">
                    {contentLabel(block.mediaKind, t)} ·{" "}
                    {block.type === "MULTIPLE_CHOICE"
                      ? t("question.multipleChoice")
                      : t("question.singleChoice")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-lg border border-line bg-surface py-0.5 pl-2 pr-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    {t("admin.scoring")}
                  </span>
                  <select
                    value={pointsFor(block)}
                    onChange={(event) => setPoints(block.id, Number(event.target.value))}
                    aria-label={t("admin.scoringAria", { number: index + 1 })}
                    className="h-7 rounded-md border-0 bg-transparent px-1 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
                  >
                    {pointOptionsFor(pointsFor(block)).map((value) => (
                      <option key={value} value={value}>
                        {formatPointLabel(value)} {t("common.pt")}
                      </option>
                    ))}
                  </select>
                </div>
                {block.questionId || blocks.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => void deleteBlock(block)}
                    disabled={saving}
                    className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-bad-50 hover:text-bad-700 disabled:opacity-40"
                    aria-label={
                      block.questionId
                        ? t("admin.deleteQuestionAria")
                        : t("admin.removeQuestionAria")
                    }
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {t("admin.answerType")}
                  </label>
                  <select
                    value={block.type}
                    onChange={(event) =>
                      changeType(block.id, event.target.value as QuestionType)
                    }
                    aria-label={t("admin.answerTypeAria", { number: index + 1 })}
                    className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                  >
                    <option value="SINGLE_CHOICE">{t("question.singleChoiceHint")}</option>
                    <option value="MULTIPLE_CHOICE">{t("question.multipleChoiceHint")}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {t("admin.contentType")}
                  </label>
                  <select
                    value={block.mediaKind}
                    onChange={(event) =>
                      updateMediaKind(block.id, event.target.value as MediaKind)
                    }
                    aria-label={t("admin.contentTypeAria", { number: index + 1 })}
                    className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                  >
                    <option value="TEXT">{t("media.text")}</option>
                    <option value="IMAGE">{t("media.image")}</option>
                    <option value="AUDIO">{t("media.audio")}</option>
                    <option value="VIDEO">{t("media.video")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {t("admin.statementWithLang", { lang: LANG_LABELS[activeLang].native })}
                </label>
                <textarea
                  value={block.text[activeLang]}
                  onChange={(event) =>
                    updateBlock(block.id, (current) => ({
                      ...current,
                      text: { ...current.text, [activeLang]: event.target.value },
                    }))
                  }
                  dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
                  rows={3}
                  aria-label={t("admin.statementAria", { number: index + 1 })}
                  className="min-h-24 w-full resize-y rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink leading-relaxed focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                  placeholder={
                    activeLang === "fr"
                      ? t("admin.officialTextPlaceholder")
                      : t("admin.translationPlaceholder")
                  }
                />
              </div>

              {block.mediaKind !== "TEXT" ? (
                <div className="rounded-xl border border-line bg-surface-muted/60 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      {t("admin.mediaSection")}
                    </p>
                    <span className="text-[11px] text-muted">
                      {contentLabel(block.mediaKind, t)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <span className="pointer-events-none absolute left-3 top-1/2 grid size-5 -translate-y-1/2 place-items-center text-muted">
                        {block.mediaKind === "VIDEO" ? (
                          <VideoIcon className="size-4" />
                        ) : block.mediaKind === "AUDIO" ? (
                          <Music className="size-4" />
                        ) : (
                          <span className="text-[9px] font-bold">IMG</span>
                        )}
                      </span>
                      <input
                        value={block.mediaUrl}
                        onChange={(event) => updateMediaUrl(block.id, event.target.value)}
                        aria-label={t("admin.mediaUrlAria", { number: index + 1 })}
                        placeholder={t("admin.mediaUrlPlaceholder")}
                        className="h-10 w-full rounded-lg border border-line bg-surface pl-10 pr-3 text-xs text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                      />
                    </div>
                    <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-bold text-ink-soft transition-colors hover:border-brand-300 hover:text-accent">
                      {uploadingId === block.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Upload className="size-3.5" />
                      )}
                      {t("admin.import")}
                      <input
                        type="file"
                        accept="image/*,video/*,audio/*"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadFile(block.id, file);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <input
                    value={block.mediaAlt[activeLang]}
                    onChange={(event) =>
                      updateMediaAlt(block.id, activeLang, event.target.value)
                    }
                    dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
                    aria-label={t("admin.altTextAria", { number: index + 1 })}
                    placeholder={t("admin.altTextPlaceholder", {
                      lang: LANG_LABELS[activeLang].native,
                    })}
                    className="mt-2 h-10 w-full rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                  />
                  {block.mediaUrl.trim() ? (
                    <div className="mt-2">
                      {(detected ?? block.mediaKind) === "IMAGE" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={block.mediaUrl}
                          src={block.mediaUrl}
                          alt=""
                          className="max-h-40 rounded-lg border border-line object-contain"
                        />
                      ) : (detected ?? block.mediaKind) === "VIDEO" ? (
                        <video
                          key={block.mediaUrl}
                          src={block.mediaUrl}
                          controls
                          className="max-h-40 rounded-lg border border-line"
                        />
                      ) : (
                        <audio
                          key={block.mediaUrl}
                          src={block.mediaUrl}
                          controls
                          className="w-full"
                        />
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      {t("admin.options")}
                    </h3>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold ring-1",
                        correctOk
                          ? "bg-ok-50 text-ok-700 ring-ok-200"
                          : "bg-bad-50 text-bad-700 ring-bad-200",
                      )}
                    >
                      {correctCount} / {expected}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted">{LANG_LABELS[activeLang].native}</p>
                </div>

                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {block.options.map((option, optionIndex) => (
                    <li
                      key={option.id}
                      className={cn(
                        "group flex items-center gap-3 px-3 py-2.5 transition-colors",
                        option.correct
                          ? "bg-ok-50/60"
                          : "bg-surface focus-within:bg-surface-muted/60",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setOptionCorrect(block.id, option.id)}
                        aria-label={t("admin.markCorrect")}
                        aria-pressed={option.correct}
                        className={cn(
                          "grid size-7 shrink-0 place-items-center border text-[11px] font-bold transition-colors",
                          block.type === "SINGLE_CHOICE" ? "rounded-full" : "rounded-lg",
                          option.correct
                            ? "border-ok-600 bg-ok-600 text-white"
                            : "border-line-strong bg-surface text-muted hover:border-accent",
                        )}
                      >
                        {option.correct ? (
                          <Check className="size-3.5" />
                        ) : (
                          String.fromCharCode(97 + optionIndex)
                        )}
                      </button>

                      <textarea
                        value={option.text[activeLang]}
                        onChange={(event) =>
                          updateOption(block.id, option.id, activeLang, event.target.value)
                        }
                        dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
                        rows={1}
                        aria-label={t("admin.optionAria", {
                          option: optionIndex + 1,
                          part: index + 1,
                        })}
                        className="min-h-9 flex-1 resize-none border-0 bg-transparent px-0 py-1 text-sm text-ink leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                      />

                      <button
                        type="button"
                        onClick={() => removeOption(block.id, option.id)}
                        disabled={block.options.length <= 2}
                        className="grid size-7 shrink-0 place-items-center rounded-lg text-muted opacity-100 transition hover:bg-bad-50 hover:text-bad-700 disabled:opacity-30 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                        aria-label={t("common.delete")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => addOption(block.id)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs font-bold text-accent transition-colors hover:bg-brand-50 hover:text-accent"
                >
                  <Plus className="size-3.5" />
                  {t("admin.addAnswer")}
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {t("admin.explanationWithLang", {
                    lang: LANG_LABELS[activeLang].native,
                  })}
                </label>
                <textarea
                  value={block.explanation[activeLang]}
                  onChange={(event) =>
                    updateBlock(block.id, (current) => ({
                      ...current,
                      explanation: {
                        ...current.explanation,
                        [activeLang]: event.target.value,
                      },
                    }))
                  }
                  dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
                  rows={2}
                  aria-label={t("admin.explanationAria", { number: index + 1 })}
                  className="w-full resize-y rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink leading-relaxed focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                  placeholder={t("admin.explanationPlaceholder")}
                />
              </div>

              {block.legacyMedia.length > 0 ? (
                <p className="text-[11px] text-muted">
                  {t("admin.legacyMediaNote", { count: block.legacyMedia.length })}
                </p>
              ) : null}
            </div>
          </section>
        );
      })}

      <button
        type="button"
        onClick={addBlock}
        className="group flex w-full items-center gap-3 rounded-2xl border border-dashed border-line bg-surface/70 px-4 py-3 text-left transition-colors hover:border-brand-300 hover:bg-brand-50"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent transition-colors group-hover:bg-brand-100">
          <Plus className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-ink">{t("admin.addAnotherPart")}</span>
          <span className="block text-xs text-muted">
            {t("admin.addAnotherPartHint")}
          </span>
        </span>
      </button>

      {error ? (
        <div className="rounded-xl border border-bad-200 bg-bad-50 px-4 py-3 text-sm font-semibold text-bad-700">
          {error}
        </div>
      ) : null}

      {!canSave ? (
        <p className="rounded-xl border border-line bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted">
          {t("admin.requiredRules")}
        </p>
      ) : null}

      <div>
        <div className="card flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="mr-auto flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-accent">
              <Layers className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {t("admin.summary")}
              </p>
              <p className="text-sm font-bold text-ink">
                {t("admin.partsPointsSummary", {
                  parts: blocks.length,
                  points: formatPointLabel(totalPoints),
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="h-10 rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:text-ink"
            >
              {t("common.cancel")}
            </button>

            {mode === "edit" ? (
              <button
                type="button"
                onClick={duplicate}
                disabled={!canSave || saving}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink-soft transition-colors hover:border-brand-300 disabled:opacity-50"
              >
                <Copy className="size-4" />
                {t("admin.duplicate")}
              </button>
            ) : null}

            <button
              type="button"
              onClick={save}
              disabled={!canSave || saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {mode === "edit" ? t("common.save") : t("admin.createQuestion")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
