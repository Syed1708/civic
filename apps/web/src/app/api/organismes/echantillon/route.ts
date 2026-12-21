import { NextResponse } from "next/server";
import { isExportFormat, loadExportQuestions, renderExport } from "@/lib/question-export";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const formatParam = url.searchParams.get("format") ?? "json";
  if (!isExportFormat(formatParam)) {
    return NextResponse.json({ error: "invalid_format" }, { status: 400 });
  }

  const questions = await loadExportQuestions({ sample: true });
  const { body, contentType, extension } = renderExport(formatParam, questions);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="civic-echantillon-15-qcm.${extension}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
