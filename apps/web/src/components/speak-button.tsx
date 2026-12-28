"use client";

import { useSyncExternalStore, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { Lang } from "@civic/core";
import { getT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SPEECH_LOCALES: Record<Lang, string> = {
  fr: "fr-FR",
  bn: "bn-BD",
  en: "en-GB",
  ar: "ar-SA",
  ps: "ps-AF",
};

const subscribeNoop = () => () => {};

function speechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function SpeakButton({
  text,
  lang,
  className,
}: {
  text: string;
  lang: Lang;
  className?: string;
}) {
  const t = getT(lang);
  const supported = useSyncExternalStore(subscribeNoop, speechSupported, () => false);
  const [speaking, setSpeaking] = useState(false);

  if (!supported || !text.trim()) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const locale = SPEECH_LOCALES[lang];
    utterance.lang = locale;
    const prefix = locale.split("-")[0].toLowerCase();
    const voices = synth.getVoices();
    const voice =
      voices.find((item) => item.lang.toLowerCase() === locale.toLowerCase()) ??
      voices.find((item) => item.lang.toLowerCase().startsWith(prefix));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  }

  const label = speaking ? t("audio.stop") : t("audio.listen");

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      aria-pressed={speaking}
      className={cn(
        "inline-grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-brand-700 transition-colors hover:border-brand-300",
        className,
      )}
    >
      {speaking ? <Square className="size-3.5 fill-current" /> : <Volume2 className="size-4" />}
    </button>
  );
}
