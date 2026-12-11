"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { cn } from "@/lib/utils";

const LANGS: Lang[] = ["fr", "bn", "en", "ar", "ps"];

type TrMap = Record<Lang, string>;
const emptyTr = (): TrMap => ({ fr: "", bn: "", en: "", ar: "", ps: "" });

interface OptionDraft {
  id: string;
  correct: boolean;
  text: TrMap;
}

export interface QuestionEditorProps {
  submodules: { id: string; code: string; label: string; moduleCode: string }[];
  initialModuleCode?: string;
  mode?: "create" | "edit";
  questionId?: string;
  initial?: {
    kind: "KNOWLEDGE" | "SITUATION";
    status: string;
    submoduleId: string;
    text: TrMap;
    explanation: TrMap;
    options: { ord: number; isCorrect: boolean; text: TrMap }[];
  };
}

export function QuestionEditor({
  submodules,
  initialModuleCode,
  mode = "create",
  questionId,
  initial,
}: QuestionEditorProps) {
  const router = useRouter();
  const [activeLang, setActiveLang] = useState<Lang>("fr");
  const [kind, setKind] = useState<"KNOWLEDGE" | "SITUATION">(initial?.kind ?? "KNOWLEDGE");
  const [status, setStatus] = useState<string>(initial?.status ?? "PUBLISHED");
  const [submoduleId, setSubmoduleId] = useState(
    initial?.submoduleId ??
      submodules.find((s) => s.moduleCode === initialModuleCode)?.id ??
      submodules[0]?.id ??
      "",
  );
  const [text, setText] = useState<TrMap>(initial?.text ?? emptyTr());
  const [explanation, setExplanation] = useState<TrMap>(initial?.explanation ?? emptyTr());
  const [options, setOptions] = useState<OptionDraft[]>(
    initial?.options.map((o, i) => ({ id: `o${i}`, correct: o.isCorrect, text: o.text })) ?? [
      { id: "o0", correct: true, text: emptyTr() },
      { id: "o1", correct: false, text: emptyTr() },
      { id: "o2", correct: false, text: emptyTr() },
      { id: "o3", correct: false, text: emptyTr() },
    ],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const correctCount = options.filter((o) => o.correct).length;
  const canSave =
    text.fr.trim().length > 0 &&
    submoduleId.length > 0 &&
    options.length === 4 &&
    correctCount === 1 &&
    options.every((o) => o.text.fr.trim().length > 0);

  function setOptionCorrect(id: string) {
    setOptions((prev) => prev.map((o) => ({ ...o, correct: o.id === id })));
  }

  function updateOption(id: string, lang: Lang, value: string) {
    setOptions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, text: { ...o.text, [lang]: value } } : o)),
    );
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(
        mode === "edit" ? `/api/admin/questions/${questionId}` : "/api/admin/questions",
        {
          method: mode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            status,
            submoduleId,
            text,
            explanation,
            options: options.map((o) => ({ isCorrect: o.correct, text: o.text })),
          }),
        },
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Échec de l'enregistrement");

      router.push("/admin/questions");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
              Sous-module
            </label>
            <select
              value={submoduleId}
              onChange={(e) => setSubmoduleId(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
            >
              {submodules.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.moduleCode} › {sub.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
              Type
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as "KNOWLEDGE" | "SITUATION")}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
            >
              <option value="KNOWLEDGE">Connaissance</option>
              <option value="SITUATION">Situation</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
              Statut
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
            >
              <option value="DRAFT">Brouillon</option>
              <option value="REVIEW">À vérifier</option>
              <option value="PUBLISHED">Publié</option>
              <option value="RETIRED">Retiré</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {LANGS.map((code) => {
            const filled = countFilled(code);
            return (
              <button
                key={code}
                type="button"
                onClick={() => setActiveLang(code)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors",
                  activeLang === code
                    ? "border-brand-500 bg-brand-50 text-brand-800"
                    : "border-line bg-white text-ink-soft hover:border-brand-300",
                )}
              >
                {LANG_LABELS[code].native}
                <span className="ml-1.5 text-[10px] font-semibold text-muted">{filled}/6</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
          Question ({LANG_LABELS[activeLang].native})
        </label>
        <textarea
          value={text[activeLang]}
          onChange={(e) => setText({ ...text, [activeLang]: e.target.value })}
          dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
          rows={3}
          className="w-full resize-y rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
          placeholder={activeLang === "fr" ? "Texte officiel de la question…" : "Traduction…"}
        />

        <label className="mt-4 mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
          Explication ({LANG_LABELS[activeLang].native})
        </label>
        <textarea
          value={explanation[activeLang]}
          onChange={(e) => setExplanation({ ...explanation, [activeLang]: e.target.value })}
          dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
          rows={2}
          className="w-full resize-y rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
          placeholder="Pourquoi cette réponse est correcte…"
        />
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted">
            Réponses ({LANG_LABELS[activeLang].native})
          </h2>
          <span
            className={cn(
              "text-[11px] font-bold",
              correctCount === 1 ? "text-ok-700" : "text-bad-700",
            )}
          >
            {correctCount} correcte
          </span>
        </div>

        <ul className="grid gap-2.5">
          {options.map((option, index) => (
            <li key={option.id} className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => setOptionCorrect(option.id)}
                aria-label="Marquer comme correcte"
                className={cn(
                  "mt-1.5 grid size-7 shrink-0 place-items-center rounded-lg border text-[11px] font-bold transition-colors",
                  option.correct
                    ? "border-ok-600 bg-ok-600 text-white"
                    : "border-stone-300 bg-white text-muted hover:border-brand-400",
                )}
              >
                {option.correct ? <Check className="size-3.5" /> : String.fromCharCode(97 + index)}
              </button>

              <textarea
                value={option.text[activeLang]}
                onChange={(e) => updateOption(option.id, activeLang, e.target.value)}
                dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
                rows={1}
                className="min-h-10 flex-1 resize-y rounded-xl border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
              />

              {options.length > 4 || index > 3 ? (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => prev.filter((o) => o.id !== option.id))}
                  className="mt-1.5 grid size-7 place-items-center rounded-lg text-muted hover:bg-bad-50 hover:text-bad-700"
                  aria-label="Supprimer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() =>
            setOptions((prev) => [
              ...prev,
              { id: `o${Date.now()}`, correct: false, text: emptyTr() },
            ])
          }
          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
        >
          <Plus className="size-3.5" />
          Ajouter une réponse
        </button>
      </section>

      {error ? <p className="text-sm font-semibold text-bad-700">{error}</p> : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!canSave || saving}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          {mode === "edit" ? "Enregistrer" : "Créer la question"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="h-11 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink-soft"
        >
          Annuler
        </button>
      </div>

      {!canSave ? (
        <p className="text-xs text-muted">
          Requis : question en français, sous-module, 4 réponses avec exactement 1 correcte.
        </p>
      ) : null}
    </div>
  );

  function countFilled(lang: Lang) {
    let filled = 0;
    if (text[lang].trim()) filled++;
    if (explanation[lang].trim()) filled++;
    for (const option of options) if (option.text[lang].trim()) filled++;
    return Math.min(filled, 6);
  }
}
