import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { isExportFormat, loadExportQuestions, renderExport } from "@/lib/question-export";
import { getExamSlugInfo, type ExamSlug } from "@/lib/seo-locales";

export async function GET(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  if (!isExportFormat(format)) {
    return NextResponse.json({ error: "invalid_format" }, { status: 400 });
  }

  const examParam = url.searchParams.get("exam");
  let exam: ExamSlug | undefined;
  if (examParam) {
    const info = getExamSlugInfo(examParam);
    if (!info) {
      return NextResponse.json({ error: "invalid_exam" }, { status: 400 });
    }
    exam = info.slug;
  }

  const questions = await loadExportQuestions({ exam });
  const { body, contentType, extension } = renderExport(format, questions);
  const suffix = exam ? `-${exam}` : "";
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="civic-question-bank${suffix}.${extension}"`,
      "Cache-Control": "no-store",
    },
  });
}
