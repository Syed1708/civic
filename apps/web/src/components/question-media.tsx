"use client";

import type { Lang, MediaAsset } from "@civic/core";
import { isRtl, resolve } from "@civic/core";

export function QuestionMedia({ media, lang }: { media: MediaAsset[]; lang: Lang }) {
  if (media.length === 0) return null;

  return (
    <div className="mt-3 grid gap-2.5">
      {media.map((asset) => {
        if (asset.kind === "TEXT") {
          const text = resolve(asset.text ?? asset.alt, lang);
          if (!text) return null;
          return (
            <p
              key={asset.id}
              lang={lang}
              dir={isRtl(lang) ? "rtl" : "ltr"}
              className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm leading-relaxed text-ink"
            >
              {text}
            </p>
          );
        }

        const url = asset.url ?? "";
        if (!url) return null;
        const alt = resolve(asset.alt, lang) || "";

        if (asset.kind === "IMAGE") {
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={asset.id}
              src={url}
              alt={alt}
              className="max-h-64 w-full rounded-xl border border-line object-contain"
            />
          );
        }

        if (asset.kind === "VIDEO") {
          return (
            <video
              key={asset.id}
              src={url}
              controls
              className="w-full rounded-xl border border-line"
            />
          );
        }

        return <audio key={asset.id} src={url} controls className="w-full" aria-label={alt} />;
      })}
    </div>
  );
}
