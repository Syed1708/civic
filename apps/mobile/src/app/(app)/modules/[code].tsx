import { useLocalSearchParams, useRouter } from "expo-router";
import { BookOpen, Check, Play } from "lucide-react-native";
import { RefreshControl, View } from "react-native";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { PremiumLock } from "@/components/learn/PremiumLock";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { Progress } from "@/components/ui/Progress";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useModule } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ModuleDetailScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = typeof params.code === "string" ? params.code : "";
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useModule(code);
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/modules");
  };

  if (query.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("nav.modules")} onBack={goBack} />
        <Screen>
          <ScreenSkeleton rows={3} />
        </Screen>
      </View>
    );
  }

  if (query.isError || !query.data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("nav.modules")} onBack={goBack} />
        <Screen>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </Screen>
      </View>
    );
  }

  const { module: mod, learning, accessible } = query.data;
  const moduleProgress = learning.byModule[mod.code] ?? {
    total: 0,
    seen: 0,
    mastered: 0,
    percent: 0,
    completedSubmodules: 0,
    totalSubmodules: mod.submodules.length,
    completed: false,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <DetailHeader title={mod.label} subtitle={t("train.title")} onBack={goBack} />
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
        <Card padded={false} style={{ overflow: "hidden" }}>
          <View style={{ flexDirection: rowDir, alignItems: "flex-start", gap: 12, padding: 16 }}>
            <ModuleIcon icon={mod.icon} color={mod.color} />
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text variant="h2">{mod.label}</Text>
              <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 6 }}>
                {mod.isPremium ? <Badge tone="brand">{t("premium.badge")}</Badge> : null}
                {accessible && moduleProgress.completed ? (
                  <Badge tone="ok" icon={<Check size={12} color={colors.ok700} />}>
                    {t("train.completed")}
                  </Badge>
                ) : accessible && moduleProgress.seen > 0 ? (
                  <Badge tone="brand">{t("train.inProgress")}</Badge>
                ) : null}
              </View>
              <Text variant="bodySm" tone="muted">
                {mod.description}
              </Text>
            </View>
          </View>

          {accessible ? (
            <>
              <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                <Button
                  title={`${t("train.start")} · ${t("common.all")}`}
                  icon={<Play size={16} color="#FFFFFF" />}
                  fullWidth
                  onPress={() =>
                    router.push({ pathname: "/practice/[code]", params: { code: mod.code } })
                  }
                />
              </View>

              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: colors.line,
                  backgroundColor: colors.surfaceMuted,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  gap: 6,
                }}
              >
                <View
                  style={{
                    flexDirection: rowDir,
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <Text variant="label">{t("train.moduleProgress")}</Text>
                  <Text
                    variant="label"
                    style={{ color: moduleProgress.completed ? colors.ok700 : colors.ink }}
                  >
                    {`${moduleProgress.percent}%`}
                  </Text>
                </View>
                <Progress
                  value={moduleProgress.percent}
                  tone={moduleProgress.completed ? "ok" : "brand"}
                />
                <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 12 }}>
                  <Text variant="caption" tone="muted">
                    {t("train.submodulesCompleted", {
                      done: moduleProgress.completedSubmodules,
                      total: moduleProgress.totalSubmodules,
                    })}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {t("train.questionsMastered", {
                      done: moduleProgress.mastered,
                      total: moduleProgress.total,
                    })}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </Card>

        {!accessible ? (
          <PremiumLock title={mod.label} />
        ) : (
          <View style={{ gap: 12 }}>
            <View
              style={{
                flexDirection: rowDir,
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <Text variant="h3">{t("train.chooseSubmodule")}</Text>
              <Text variant="caption" tone="muted" weight="semibold">
                {t("train.submodulesCompleted", {
                  done: moduleProgress.completedSubmodules,
                  total: moduleProgress.totalSubmodules,
                })}
              </Text>
            </View>

            {mod.submodules.map((sub) => {
              const subProgress = learning.bySubmodule[sub.code] ?? {
                total: sub.questionCount,
                seen: 0,
                mastered: 0,
                percent: 0,
                completed: false,
                accuracy: 0,
              };
              const actionLabel = subProgress.completed
                ? t("train.restart")
                : subProgress.seen > 0
                  ? t("train.continue")
                  : t("train.start");

              return (
                <Card key={sub.code} style={{ gap: 12 }}>
                  <View
                    style={{
                      flexDirection: rowDir,
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 6 }}>
                        <Text variant="h3">{sub.label}</Text>
                        <Badge
                          tone={
                            subProgress.completed
                              ? "ok"
                              : subProgress.seen > 0
                                ? "brand"
                                : "neutral"
                          }
                        >
                          {subProgress.completed
                            ? t("train.completed")
                            : subProgress.seen > 0
                              ? t("train.inProgress")
                              : t("train.notStarted")}
                        </Badge>
                      </View>
                      <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
                        {sub.questionCount > 0
                          ? `${sub.questionCount} ${t("common.questions")}`
                          : t("train.empty")}
                      </Text>
                    </View>
                    {sub.examQuota > 0 ? (
                      <Badge tone="brand">{`x${sub.examQuota}`}</Badge>
                    ) : null}
                  </View>

                  <View style={{ gap: 5 }}>
                    <View
                      style={{
                        flexDirection: rowDir,
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <Text variant="caption" tone="muted">
                        {t("train.questionsMastered", {
                          done: subProgress.mastered,
                          total: subProgress.total,
                        })}
                      </Text>
                      <Text
                        variant="caption"
                        weight="semibold"
                        style={{ color: subProgress.completed ? colors.ok700 : colors.ink }}
                      >
                        {`${subProgress.percent}%`}
                      </Text>
                    </View>
                    <Progress
                      value={subProgress.percent}
                      tone={subProgress.completed ? "ok" : "brand"}
                    />
                    {subProgress.seen > 0 ? (
                      <Text variant="caption" tone="muted">
                        {`${t("progress.accuracy")} ${subProgress.accuracy}%`}
                      </Text>
                    ) : null}
                  </View>

                  <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 8 }}>
                    {sub.hasTheory ? (
                      <Button
                        title={t("nav.theory")}
                        variant="outline"
                        size="sm"
                        icon={<BookOpen size={14} color={colors.inkSoft} />}
                        onPress={() =>
                          router.push({
                            pathname: "/modules/[code]/theory/[submodule]",
                            params: { code: mod.code, submodule: sub.code },
                          })
                        }
                      />
                    ) : null}
                    {sub.questionCount > 0 ? (
                      <Button
                        title={actionLabel}
                        variant={subProgress.completed ? "outline" : "primary"}
                        size="sm"
                        icon={
                          <Play
                            size={14}
                            color={subProgress.completed ? colors.inkSoft : "#FFFFFF"}
                          />
                        }
                        onPress={() =>
                          router.push({
                            pathname: "/practice/[code]",
                            params: { code: mod.code, submodule: sub.code },
                          })
                        }
                      />
                    ) : null}
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </Screen>
    </View>
  );
}
