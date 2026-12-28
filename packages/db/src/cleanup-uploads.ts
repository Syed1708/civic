import { PrismaClient } from "@prisma/client";
import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

const prisma = new PrismaClient();
const UPLOADS_ROOT = process.env.UPLOADS_DIR?.trim()
  ? path.resolve(process.env.UPLOADS_DIR.trim())
  : path.resolve(process.cwd(), "../../apps/web/uploads");
const MIN_AGE_MS = 24 * 60 * 60 * 1000;
const URL_RE = /\/api\/media\/[a-z]+\/[A-Za-z0-9-]+\.[a-z0-9]{2,5}/g;
const KINDS = ["image", "video", "audio"];

async function main() {
  const [mediaRows, theoryRows] = await Promise.all([
    prisma.questionMedia.findMany({ where: { url: { not: null } }, select: { url: true } }),
    prisma.theory.findMany({
      select: { bodyFr: true, bodyBn: true, bodyEn: true, bodyAr: true, bodyPs: true },
    }),
  ]);

  const referenced = new Set<string>();
  const collect = (text: string | null) => {
    if (!text) return;
    for (const match of text.matchAll(URL_RE)) referenced.add(match[0]);
  };
  for (const row of mediaRows) collect(row.url);
  for (const row of theoryRows) {
    collect(row.bodyFr);
    collect(row.bodyBn);
    collect(row.bodyEn);
    collect(row.bodyAr);
    collect(row.bodyPs);
  }

  const now = Date.now();
  let kept = 0;
  let removed = 0;
  for (const kind of KINDS) {
    const dir = path.join(UPLOADS_ROOT, kind);
    let files: string[];
    try {
      files = await readdir(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      const full = path.join(dir, file);
      const url = `/api/media/${kind}/${file}`;
      if (referenced.has(url)) {
        kept++;
        continue;
      }
      try {
        const info = await stat(full);
        if (!info.isFile() || now - info.mtimeMs < MIN_AGE_MS) {
          kept++;
          continue;
        }
        await unlink(full);
        removed++;
        console.log(`removed ${url}`);
      } catch (error) {
        console.error(`skip ${url}`, error);
      }
    }
  }

  console.log(`Uploads cleanup: kept ${kept}, removed ${removed} (root: ${UPLOADS_ROOT})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
