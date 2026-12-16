import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import {
  generateMockTests,
  validateGenerateMockTests,
  type GenerateMockTestsPayload,
} from "@/lib/admin-mock-tests";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: GenerateMockTestsPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateGenerateMockTests(payload);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  try {
    const result = await generateMockTests(payload.examTypeId!, payload.count!);
    return NextResponse.json({ ids: result.ids });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
