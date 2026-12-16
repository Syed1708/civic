import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import {
  upsertExamConfig,
  validateMockTest,
  type MockTestPayload,
} from "@/lib/admin-mock-tests";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ examTypeId: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { examTypeId } = await params;

  let payload: MockTestPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateMockTest(payload);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  try {
    const config = await upsertExamConfig(examTypeId, payload);
    return NextResponse.json({ id: config.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
