import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  createQuestionGroup,
  type QuestionGroupPayload,
} from "@/lib/admin-questions";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "EDITOR")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: QuestionGroupPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    const ids = await createQuestionGroup(payload);
    return NextResponse.json({ ids });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "invalid payload" },
      { status: 422 },
    );
  }
}
