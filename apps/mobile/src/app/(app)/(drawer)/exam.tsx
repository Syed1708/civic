import { formatPoints } from "@civic/core";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  ClipboardCheck,
  Clock,
  GraduationCap,
  ListChecks,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, RefreshControl, View } from "react-native";

import { PremiumLock } from "@/components/learn/PremiumLock";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useExamCatalog } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

function Meta({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      {icon}
      <Text variant="caption" tone="muted" weight="semibold">
        {children}
      </Text>
    </View>
  );
}

export default function ExamScreen() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useExamCatalog();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const totalTests = query.data
    ? query.data.groups.reduce((sum, group) => sum + group.mockTests.length, 0)
    : 0;

  const header = (
    <PageHeader
      icon={<ClipboardCheck size={20} color={colors.accent} />}
      title={t("exam.title")}
      subtitle={`${t("exam.choose")} · ${t("exam.skipNote")}`}
      actions={
        totalTests > 0 ? (
          <Badge tone="brand">{t("exam.testsCount", { count: totalTests })}</Badge>
        ) : undefined
      }
    />
  );

  if (query.isPending) {
    return (
      <Screen>
        {header}
        <ScreenSkeleton rows={3} />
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

  if (!query.data.premium) {
    return (
      <Screen>
        {header}
        <PremiumLock title={t("exam.title")} description={t("premium.examLockedBody")} />
      </Screen>
    );
  }

  const groups = query.data.groups;
  const arrow = (
    <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
      <ChevronRight size={15} color={colors.accent} />
    </View>
  );

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {header}

      {groups.length === 0 ? (
        <Card style={{ paddingVertical: 24 }}>
          <Text variant="bodySm" tone="muted" align="center">
            {t("exam.empty")}
          </Text>
        </Card>
      ) : (
        groups.map(({ examType, config, mockTests }) => {
          const durationMin = Math.round(config.durationSec / 60);
          return (
            <Card key={examType.id} style={{ gap: 14 }}>
              <View
                style={{
                  flexDirection: rowDir,
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <View
                    style={{
                      flexDirection: rowDir,
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text variant="h2" style={{ flexShrink: 1 }}>
                      {examType.label}
                    </Text>
                    <Badge tone="neutral">{examType.code}</Badge>
                    <Badge tone="neutral">{examType.minLevel}</Badge>
                  </View>
                  <View
                    style={{
                      flexDirection: rowDir,
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Meta icon={<ListChecks size={12} color={colors.muted} />}>
                      {`${config.questionCount} ${t("common.questions")}`}
                    </Meta>
                    <Meta icon={<Clock size={12} color={colors.muted} />}>
                      {`${durationMin} ${t("common.minutes")}`}
                    </Meta>
                    <Meta icon={<GraduationCap size={12} color={colors.muted} />}>
                      {t("exam.passMark", {
                        pass: config.passMark,
                        total: config.questionCount,
                        percent: Math.round(config.passRatio * 100),
                      })}
                    </Meta>
                  </View>
                </View>
                <Badge tone="neutral">{t("exam.testsCount", { count: mockTests.length })}</Badge>
              </View>

              <View style={{ gap: 8 }}>
                {mockTests.map((mockTest) => {
                  const last = mockTest.lastAttempt;
                  return (
                    <Pressable
                      key={mockTest.id}
                      accessibilityRole="button"
                      onPress={() =>
                        router.push({
                          pathname: "/exam/[mockTestId]",
                          params: { mockTestId: mockTest.id },
                        })
                      }
                      style={({ pressed }) => ({
                        flexDirection: rowDir,
                        alignItems: "center",
                        gap: 10,
                        borderRadius: radius.xl,
                        borderWidth: 1,
                        borderColor: pressed ? colors.brand300 : colors.line,
                        backgroundColor: pressed ? colors.brand50 : colors.surfaceMuted,
                        padding: 12,
                      })}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: radius.lg,
                          borderWidth: 1,
                          borderColor: colors.brand200,
                          backgroundColor: colors.surface,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text variant="label" tone="accent" weight="bold">
                          {`#${mockTest.number}`}
                        </Text>
                      </View>

                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text variant="label" numberOfLines={1}>
                          {t("exam.mockNumber", { number: mockTest.number })}
                        </Text>
                        <View
                          style={{
                            flexDirection: rowDir,
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <Meta icon={<ListChecks size={11} color={colors.muted} />}>
                            {`${mockTest.questionCount} ${t("common.questions")}`}
                          </Meta>
                          <Meta icon={<Clock size={11} color={colors.muted} />}>
                            {`${durationMin} ${t("common.minutes")}`}
                          </Meta>
                        </View>
                        {last ? (
                          <View
                            style={{
                              flexDirection: rowDir,
                              flexWrap: "wrap",
                              alignItems: "center",
                              gap: 6,
                              marginTop: 4,
                            }}
                          >
                            <Badge tone={last.passed ? "ok" : "bad"}>
                              {`${formatPoints(last.score ?? 0)}/${formatPoints(last.total)}`}
                            </Badge>
                            <Text
                              variant="caption"
                              weight="semibold"
                              style={{ color: last.passed ? colors.ok700 : colors.bad700 }}
                            >
                              {last.passed ? t("exam.passed") : t("exam.failed")}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: radius.md,
                          borderWidth: 1,
                          borderColor: colors.line,
                          backgroundColor: colors.surface,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {arrow}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
