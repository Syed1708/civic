import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { regenerateMockTest } from "@/lib/admin-mock-tests";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const mockTest = await regenerateMockTest(id);
    return NextResponse.json({ id: mockTest.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
