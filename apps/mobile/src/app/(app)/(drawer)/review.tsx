import { useRouter } from "expo-router";
import { Repeat2 } from "lucide-react-native";

import { PracticeRunner } from "@/components/learn/PracticeRunner";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { useReview } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ReviewScreen() {
  const { t } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useReview();

  const header = (
    <PageHeader
      icon={<Repeat2 size={20} color={colors.accent} />}
      title={t("progress.reviewNow")}
      subtitle={
        query.data ? `${query.data.questions.length} ${t("common.questions")}` : undefined
      }
    />
  );

  if (query.isPending) {
    return (
      <Screen>
        {header}
        <ScreenSkeleton rows={2} />
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen>
        {header}
        <QueryError error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  if (query.data.questions.length === 0) {
    return (
      <Screen>
        {header}
        <EmptyState
          icon={<Repeat2 size={26} color={colors.accent} />}
          title={t("progress.due")}
          body={t("review.empty")}
        >
          <Button
            title={t("exam.start")}
            fullWidth
            onPress={() => router.push("/exam")}
          />
          <Button
            title={t("nav.modules")}
            variant="outline"
            fullWidth
            onPress={() => router.push("/modules")}
          />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      <PracticeRunner
        questions={query.data.questions}
        settings={query.data.languageSettings}
        onFinish={() => router.replace("/dashboard")}
        finishLabel={t("nav.dashboard")}
      />
    </Screen>
  );
}
