import { getSession, isAdminRole } from "@/lib/session";
import { getModuleAccessMap } from "@/lib/access";
import { prisma } from "@civic/db";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { mimeForFile, resolveUploadPath } from "@/lib/uploads";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const session = await getSession();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });

  const { path: segments } = await params;
  const file = resolveUploadPath(segments);
  if (!file) return new Response("Not found", { status: 404 });

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const suffix = `/api/media/${segments.join("/")}`;

  const [mediaRefs, theoryRefs] = await Promise.all([
    prisma.questionMedia.findMany({
      where: { url: { contains: suffix } },
      select: {
        question: {
          select: {
            submodules: {
              select: { submodule: { select: { module: { select: { code: true } } } } },
            },
          },
        },
      },
    }),
    prisma.theory.findMany({
      where: {
        OR: [
          { bodyFr: { contains: suffix } },
          { bodyBn: { contains: suffix } },
          { bodyEn: { contains: suffix } },
          { bodyAr: { contains: suffix } },
          { bodyPs: { contains: suffix } },
        ],
      },
      select: { submodule: { select: { module: { select: { code: true } } } } },
    }),
  ]);

  const referenceModules = [
    ...mediaRefs.flatMap((ref) =>
      ref.question.submodules.map((link) => link.submodule.module.code),
    ),
    ...theoryRefs.map((ref) => ref.submodule.module.code),
  ];
  if (referenceModules.length === 0 && !isAdminRole(role)) {
    return new Response("Forbidden", { status: 403 });
  }
  if (
    referenceModules.length > 0 &&
    !referenceModules.some((code) => access.accessible[code] === true)
  ) {
    return new Response("Forbidden", { status: 403 });
  }

  try {
    const info = await stat(file);
    if (!info.isFile()) return new Response("Not found", { status: 404 });

    const stream = Readable.toWeb(createReadStream(file)) as ReadableStream;
    return new Response(stream, {
      headers: {
        "Content-Type": mimeForFile(file),
        "Content-Length": String(info.size),
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
