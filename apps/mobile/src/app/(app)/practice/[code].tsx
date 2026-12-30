import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { PracticeRunner } from "@/components/learn/PracticeRunner";
import { PremiumLock } from "@/components/learn/PremiumLock";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api";
import { useModule, usePractice } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function PracticeScreen() {
  const params = useLocalSearchParams<{ code?: string; submodule?: string }>();
  const code = typeof params.code === "string" ? params.code : "";
  const submodule = typeof params.submodule === "string" && params.submodule ? params.submodule : null;
  const { t } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = usePractice(code, submodule);
  const moduleQuery = useModule(code);

  const moduleLabel =
    query.data?.module.label ?? moduleQuery.data?.module.label ?? t("train.title");
  const subtitle =
    query.data?.submodule?.label ?? moduleQuery.data?.module.label ?? t("train.title");

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/modules/[code]", params: { code } });
  };

  const locked =
    (query.error instanceof ApiError && query.error.code === "premium_required") ||
    (query.error instanceof ApiError && query.error.status === 403);

  if (query.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={moduleLabel} subtitle={subtitle} onBack={goBack} />
        <Screen>
          <ScreenSkeleton rows={2} />
        </Screen>
      </View>
    );
  }

  if (locked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={moduleLabel} subtitle={subtitle} onBack={goBack} />
        <Screen>
          <PremiumLock title={moduleQuery.data?.module.label} />
        </Screen>
      </View>
    );
  }

  if (query.isError || !query.data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={moduleLabel} subtitle={subtitle} onBack={goBack} />
        <Screen>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </Screen>
      </View>
    );
  }

  if (query.data.questions.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={moduleLabel} subtitle={subtitle} onBack={goBack} />
        <Screen>
          <EmptyState title={t("train.title")} body={t("train.empty")}>
            <Button title={t("common.back")} variant="outline" fullWidth onPress={goBack} />
          </EmptyState>
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <DetailHeader title={moduleLabel} subtitle={subtitle} onBack={goBack} />
      <Screen>
        <Text variant="caption" tone="muted" weight="semibold">
          {t("train.instant")}
        </Text>
        <PracticeRunner
          questions={query.data.questions}
          settings={query.data.languageSettings}
          onFinish={goBack}
          finishLabel={t("common.back")}
        />
      </Screen>
    </View>
  );
}
