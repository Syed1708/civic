import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { getExamQuotaRows, getExamTypeWithMockTests } from "@/lib/exam-configs";
import { MockTestForm } from "@/components/admin/mock-test-form";
import { MockTestItems } from "@/components/admin/mock-test-items";
import {
  defaultsForExamCode,
  mockTestValuesFromConfig,
} from "@/lib/admin-mock-tests-shared";

export const metadata = { title: "Modifier l'examen blanc" };

export default async function EditMockTestPage({
  params,
}: {
  params: Promise<{ examTypeId: string }>;
}) {
  const { examTypeId } = await params;
  const lang = await getLang();

  const [examType, quotaRows] = await Promise.all([
    getExamTypeWithMockTests(examTypeId),
    getExamQuotaRows(),
  ]);

  if (!examType) notFound();

  const config = examType.config;
  const initial = config ? mockTestValuesFromConfig(config) : defaultsForExamCode(examType.code);
  const mockTests = (config?.mockTests ?? []).map((mockTest) => ({
    id: mockTest.id,
    order: mockTest.order,
    isActive: mockTest.isActive,
    questionCount: mockTest._count.questions,
  }));

  return (
    <div className="animate-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Examen blanc · {pickLabel(lang, examType)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Configuration commune et catalogue d&apos;examens blancs numérotés.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" className="font-mono">
            {examType.code}
          </Badge>
          <Badge tone="neutral">Niveau {examType.minLevel}</Badge>
          {config ? (
            <Badge tone={config.isActive ? "ok" : "neutral"}>
              {config.isActive ? "Config active" : "Config inactive"}
            </Badge>
          ) : null}
        </div>
      </header>

      <MockTestForm examTypeId={examType.id} initial={initial} quotaRows={quotaRows} />

      <MockTestItems
        examTypeId={examType.id}
        items={mockTests}
        expectedCount={config?.questionCount ?? null}
      />

      <p className="text-xs text-muted">
        <Link href="/admin/mock-tests" className="font-bold text-brand-700 hover:underline">
          ← Retour aux examens blancs
        </Link>
      </p>
    </div>
  );
}
