import { useRouter } from "expo-router";
import { BookOpen, Check, ChevronRight, Lock } from "lucide-react-native";
import { Pressable, RefreshControl, View } from "react-native";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useModules } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ModulesScreen() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useModules();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const header = (
    <PageHeader
      icon={<BookOpen size={20} color={colors.accent} />}
      title={t("train.title")}
      subtitle={t("train.subtitle")}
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

  const { modules, learning, moduleStats } = query.data;
  const accuracyByCode = new Map(moduleStats.map((stat) => [stat.code, stat]));
  const arrow = (
    <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
      <ChevronRight size={16} color={colors.muted} />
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

      {modules.length === 0 ? (
        <Card style={{ paddingVertical: 24 }}>
          <Text variant="bodySm" tone="muted" align="center">
            {t("train.empty")}
          </Text>
        </Card>
      ) : null}

      {modules.map((mod) => {
        const locked = mod.accessible === false;
        const completion = learning.byModule[mod.code] ?? {
          total: mod.questionCount,
          seen: 0,
          mastered: 0,
          percent: 0,
          completedSubmodules: 0,
          totalSubmodules: mod.submodules.length,
          completed: false,
        };
        const accuracy = accuracyByCode.get(mod.code)?.accuracy ?? 0;

        return (
          <Pressable
            key={mod.code}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: "/modules/[code]", params: { code: mod.code } })
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
          >
            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: rowDir, alignItems: "flex-start", gap: 12 }}>
                <ModuleIcon icon={mod.icon} color={mod.color} />
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text variant="h3">{mod.label}</Text>
                  <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 6 }}>
                    {locked ? (
                      <Badge tone="brand" icon={<Lock size={10} color={colors.accent} />}>
                        {t("premium.badge")}
                      </Badge>
                    ) : completion.completed ? (
                      <Badge tone="ok" icon={<Check size={12} color={colors.ok700} />}>
                        {t("train.completed")}
                      </Badge>
                    ) : completion.seen > 0 ? (
                      <Badge tone="brand">{t("train.inProgress")}</Badge>
                    ) : null}
                  </View>
                  <Text variant="bodySm" tone="muted">
                    {mod.description}
                  </Text>
                </View>
                {arrow}
              </View>

              {locked ? (
                <Text variant="bodySm" tone="accent" weight="semibold">
                  {t("premium.lockedCardHint")}
                </Text>
              ) : (
                <View style={{ gap: 6 }}>
                  <View
                    style={{
                      flexDirection: rowDir,
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <Text variant="caption" tone="muted">
                      {t("train.submodulesCompleted", {
                        done: completion.completedSubmodules,
                        total: completion.totalSubmodules,
                      })}
                    </Text>
                    <Text
                      variant="label"
                      style={{ color: completion.completed ? colors.ok700 : colors.ink }}
                    >
                      {`${completion.percent}%`}
                    </Text>
                  </View>
                  <Progress
                    value={completion.percent}
                    tone={completion.completed ? "ok" : "brand"}
                  />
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
                        done: completion.mastered,
                        total: completion.total,
                      })}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {`${t("progress.accuracy")} ${accuracy}%`}
                    </Text>
                  </View>
                </View>
              )}
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
