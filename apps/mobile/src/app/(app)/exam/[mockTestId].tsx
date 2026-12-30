import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { ExamRunner } from "@/components/learn/ExamRunner";
import { PremiumLock } from "@/components/learn/PremiumLock";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { ApiError } from "@/lib/api";
import { useExamPrep } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ExamRunnerScreen() {
  const params = useLocalSearchParams<{ mockTestId?: string }>();
  const mockTestId = typeof params.mockTestId === "string" ? params.mockTestId : "";
  const { t } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useExamPrep(mockTestId);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/exam");
  };

  const locked =
    (query.error instanceof ApiError && query.error.code === "premium_required") ||
    (query.error instanceof ApiError && query.error.status === 403);

  if (query.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.title")} onBack={goBack} />
        <Screen>
          <ScreenSkeleton rows={3} />
        </Screen>
      </View>
    );
  }

  if (locked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.title")} onBack={goBack} />
        <Screen>
          <PremiumLock title={t("exam.title")} description={t("premium.examLockedBody")} />
        </Screen>
      </View>
    );
  }

  if (query.isError || !query.data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.title")} onBack={goBack} />
        <Screen>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </Screen>
      </View>
    );
  }

  if (query.data.questions.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.title")} onBack={goBack} />
        <Screen>
          <EmptyState title={t("exam.title")} body={t("exam.empty")}>
            <Button title={t("common.back")} variant="outline" fullWidth onPress={goBack} />
          </EmptyState>
        </Screen>
      </View>
    );
  }

  return <ExamRunner prep={query.data} mockTestId={mockTestId} onBack={goBack} />;
}
