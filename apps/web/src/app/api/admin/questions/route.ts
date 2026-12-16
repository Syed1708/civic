import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { createQuestion, validatePayload, type QuestionPayload } from "@/lib/admin-questions";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "EDITOR")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: QuestionPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validatePayload(payload);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  const question = await createQuestion(payload);
  return NextResponse.json({ id: question.id });
}
