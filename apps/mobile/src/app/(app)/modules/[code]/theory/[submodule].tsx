import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, Clock, Play } from "lucide-react-native";
import { RefreshControl, View } from "react-native";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { RichText } from "@/components/learn/RichText";
import { PremiumLock } from "@/components/learn/PremiumLock";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { TextLink } from "@/components/ui/TextLink";
import { ApiError } from "@/lib/api";
import { useModule, useTheory } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { resolve } from "@civic/core";

export default function TheoryReaderScreen() {
  const params = useLocalSearchParams<{ code?: string; submodule?: string }>();
  const code = typeof params.code === "string" ? params.code : "";
  const submoduleCode = typeof params.submodule === "string" ? params.submodule : "";
  const { t, lang, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const moduleQuery = useModule(code);
  const theoryQuery = useTheory(submoduleCode);
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const mod = moduleQuery.data?.module ?? null;
  const modAccessible = moduleQuery.data?.accessible ?? true;
  const theoryLocked =
    !modAccessible ||
    (theoryQuery.error instanceof ApiError && theoryQuery.error.code === "premium_required");

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/theory");
  };
  const goToTheory = (nextSubmodule: string) =>
    router.replace({
      pathname: "/modules/[code]/theory/[submodule]",
      params: { code, submodule: nextSubmodule },
    });

  if (moduleQuery.isPending || (theoryQuery.isPending && !theoryLocked)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={mod?.label ?? t("nav.theory")} subtitle={t("nav.theory")} onBack={goBack} />
        <Screen>
          <ScreenSkeleton rows={3} />
        </Screen>
      </View>
    );
  }

  if (theoryLocked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={mod?.label ?? t("nav.theory")} subtitle={t("nav.theory")} onBack={goBack} />
        <Screen>
          <PremiumLock title={mod?.label} />
        </Screen>
      </View>
    );
  }

  if (moduleQuery.isError || theoryQuery.isError || !moduleQuery.data || !theoryQuery.data) {
    const error = theoryQuery.error ?? moduleQuery.error;
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={mod?.label ?? t("nav.theory")} subtitle={t("nav.theory")} onBack={goBack} />
        <Screen>
          <QueryError
            error={error}
            onRetry={() => {
              void moduleQuery.refetch();
              void theoryQuery.refetch();
            }}
          />
        </Screen>
      </View>
    );
  }

  const moduleData = moduleQuery.data.module;
  const theory = theoryQuery.data;
  const title = resolve(theory.title, lang) || theory.submoduleLabel;
  const bodyHtml = resolve(theory.body, lang);

  const theorySubs = moduleData.submodules.filter((sub) => sub.hasTheory);
  const currentIndex = theorySubs.findIndex((sub) => sub.code === submoduleCode);
  const previousSub = currentIndex > 0 ? theorySubs[currentIndex - 1] : null;
  const nextSub =
    currentIndex >= 0 && currentIndex < theorySubs.length - 1
      ? theorySubs[currentIndex + 1]
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <DetailHeader title={moduleData.label} subtitle={t("nav.theory")} onBack={goBack} />
      <Screen
        refreshControl={
          <RefreshControl
            refreshing={theoryQuery.isRefetching}
            onRefresh={() => void theoryQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <TextLink
          label={t("theory.back")}
          onPress={() => router.replace("/theory")}
          style={{ alignSelf: dir === "rtl" ? "flex-start" : "flex-end" }}
        />

        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: rowDir, alignItems: "flex-start", gap: 12 }}>
            <ModuleIcon icon={moduleData.icon} color={moduleData.color} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="eyebrow" tone="accent">
                {theory.submoduleLabel}
              </Text>
              <Text variant="h1" style={{ marginTop: 4, fontSize: 24, lineHeight: 30 }}>
                {title}
              </Text>
              <View
                style={{
                  marginTop: 6,
                  flexDirection: rowDir,
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                {theory.readingMinutes != null ? (
                  <View style={{ flexDirection: rowDir, alignItems: "center", gap: 4 }}>
                    <Clock size={13} color={colors.muted} />
                    <Text variant="caption" tone="muted" weight="semibold">
                      {`${theory.readingMinutes} ${t("common.min")}`}
                    </Text>
                  </View>
                ) : null}
                <Text variant="caption" tone="muted" weight="semibold">
                  {moduleData.label}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        <Card style={{ padding: 18 }}>
          {bodyHtml.trim() ? (
            <RichText html={bodyHtml} lang={lang} />
          ) : (
            <Text variant="bodySm" tone="muted" align="center">
              {t("theory.emptySubmodule")}
            </Text>
          )}
        </Card>

        <Button
          title={t("train.start")}
          icon={<Play size={16} color="#FFFFFF" />}
          fullWidth
          onPress={() =>
            router.push({
              pathname: "/practice/[code]",
              params: { code: moduleData.code, submodule: theory.submoduleCode },
            })
          }
        />

        {previousSub || nextSub ? (
          <View style={{ flexDirection: rowDir, gap: 10 }}>
            {previousSub ? (
              <Button
                title={t("theory.previous")}
                variant="outline"
                size="sm"
                style={{ flex: 1 }}
                icon={
                  <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
                    <ArrowLeft size={14} color={colors.inkSoft} />
                  </View>
                }
                onPress={() => goToTheory(previousSub.code)}
              />
            ) : (
              <View style={{ flex: 1 }} />
            )}
            {nextSub ? (
              <Button
                title={t("theory.next")}
                variant="outline"
                size="sm"
                style={{ flex: 1 }}
                rightIcon={
                  <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
                    <ArrowRight size={14} color={colors.inkSoft} />
                  </View>
                }
                onPress={() => goToTheory(nextSub.code)}
              />
            ) : (
              <View style={{ flex: 1 }} />
            )}
          </View>
        ) : null}
      </Screen>
    </View>
  );
}
