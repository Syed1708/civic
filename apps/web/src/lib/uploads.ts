import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getRequestT } from "@/lib/server-i18n";

type UploadKind = "image" | "video" | "audio";

const ROOT = process.env.UPLOADS_DIR?.trim()
  ? path.resolve(process.env.UPLOADS_DIR.trim())
  : path.join(process.cwd(), "uploads");

const MIME: Record<string, { kind: UploadKind; ext: string }> = {
  "image/jpeg": { kind: "image", ext: "jpg" },
  "image/png": { kind: "image", ext: "png" },
  "image/webp": { kind: "image", ext: "webp" },
  "image/gif": { kind: "image", ext: "gif" },
  "video/mp4": { kind: "video", ext: "mp4" },
  "video/webm": { kind: "video", ext: "webm" },
  "video/ogg": { kind: "video", ext: "ogv" },
  "audio/mpeg": { kind: "audio", ext: "mp3" },
  "audio/mp4": { kind: "audio", ext: "m4a" },
  "audio/wav": { kind: "audio", ext: "wav" },
  "audio/x-wav": { kind: "audio", ext: "wav" },
  "audio/ogg": { kind: "audio", ext: "ogg" },
  "audio/webm": { kind: "audio", ext: "weba" },
};

const LIMIT: Record<UploadKind, number> = {
  image: 5 * 1024 * 1024,
  audio: 20 * 1024 * 1024,
  video: 200 * 1024 * 1024,
};

const KIND_DIRS: UploadKind[] = ["image", "video", "audio"];

export interface SavedUpload {
  url: string;
  kind: UploadKind;
  mimeType: string;
  size: number;
}

export async function saveUpload(file: File): Promise<SavedUpload> {
  const t = await getRequestT();
  const spec = MIME[file.type];
  if (!spec) throw new Error(t("error.unsupportedFileType"));

  if (file.size <= 0) throw new Error(t("error.emptyFile"));
  if (file.size > LIMIT[spec.kind]) {
    throw new Error(
      t("error.fileTooLarge", { max: Math.round(LIMIT[spec.kind] / 1024 / 1024) }),
    );
  }

  const name = `${randomUUID()}.${spec.ext}`;
  const directory = path.join(/*turbopackIgnore: true*/ ROOT, spec.kind);
  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(/*turbopackIgnore: true*/ directory, name),
    Buffer.from(await file.arrayBuffer()),
  );

  return {
    url: `/api/media/${spec.kind}/${name}`,
    kind: spec.kind,
    mimeType: file.type,
    size: file.size,
  };
}

/** Resolve a media URL's path segments to a file inside uploads/, rejecting traversal. */
export function resolveUploadPath(segments: string[]): string | null {
  if (segments.length !== 2) return null;
  const [kind, name] = segments;
  if (!KIND_DIRS.includes(kind as UploadKind)) return null;
  if (!/^[a-zA-Z0-9-]+\.[a-z0-9]{2,5}$/.test(name)) return null;

  const root = path.resolve(ROOT);
  const file = path.resolve(root, kind, name);
  if (!file.startsWith(`${root}${path.sep}`)) return null;
  return file;
}

/** Delete an internal upload by its `/api/media/<kind>/<name>` URL. External URLs are ignored. */
export async function deleteUploadByUrl(url: string): Promise<void> {
  const match = /^\/api\/media\/([^/]+)\/([^/?#]+)$/.exec(url);
  if (!match) return;
  const file = resolveUploadPath([match[1], match[2]]);
  if (!file) return;
  await unlink(file).catch(() => {});
}

export function mimeForFile(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase().slice(1);
  for (const [mime, spec] of Object.entries(MIME)) {
    if (spec.ext === ext) return mime;
  }
  return "application/octet-stream";
}
