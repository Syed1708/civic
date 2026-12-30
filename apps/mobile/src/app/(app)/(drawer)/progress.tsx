import { useRouter } from "expo-router";
import {
  CalendarDays,
  Eye,
  Flame,
  LineChart,
  Target,
} from "lucide-react-native";
import { Pressable, RefreshControl, View } from "react-native";

import { PremiumUpsell } from "@/components/learn/PremiumUpsell";
import { RecentAttemptsCard } from "@/components/learn/RecentAttemptsCard";
import { StatCard } from "@/components/learn/StatCard";
import { Card } from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useProgress } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function ProgressScreen() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useProgress();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const header = (
    <PageHeader
      icon={<LineChart size={20} color={colors.accent} />}
      title={t("progress.title")}
      subtitle={t("progress.subtitle")}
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

  const { overview, streak, dailyCount, settings, access } = query.data;
  const toneFor = (accuracy: number) =>
    accuracy >= 80 ? "ok" : accuracy >= 50 ? "brand" : "bad";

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

      {!access.hasPremium ? <PremiumUpsell /> : null}

      <View style={{ flexDirection: rowDir, gap: 12 }}>
        <StatCard
          icon={<Target size={15} color={colors.accent} />}
          label={t("progress.overall")}
          value={`${overview.overallAccuracy}%`}
        />
        <StatCard
          icon={<Eye size={15} color={colors.accent} />}
          label={t("progress.seen")}
          value={`${overview.distinctSeen}`}
        />
      </View>

      <View style={{ flexDirection: rowDir, gap: 12 }}>
        <StatCard
          icon={<Flame size={15} color={colors.accent} />}
          label={t("progress.streak")}
          value={`${streak}`}
          hint={t("progress.days")}
        />
        <StatCard
          icon={<CalendarDays size={15} color={colors.accent} />}
          label={t("progress.today")}
          value={`${dailyCount}/${settings.dailyGoal}`}
          hint={t("progress.goal")}
        />
      </View>

      <Card padded={false} style={{ overflow: "hidden" }}>
        <View
          style={{
            flexDirection: rowDir,
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.line,
            paddingHorizontal: 14,
            paddingVertical: 12,
          }}
        >
          <Text variant="eyebrow" tone="muted">
            {t("progress.byModule")}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.push("/review")}
          >
            <Text variant="caption" tone="accent" weight="semibold">
              {`${t("progress.due")}: ${overview.dueCount}`}
            </Text>
          </Pressable>
        </View>

        {overview.moduleStats.map((stat, index) => (
          <View
            key={stat.code}
            style={{
              flexDirection: rowDir,
              alignItems: "center",
              gap: 12,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.line,
            }}
          >
            <ModuleIcon icon={stat.icon} color={stat.color} size="sm" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View
                style={{
                  flexDirection: rowDir,
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>
                  {stat.label}
                </Text>
                <Text variant="caption" tone="muted" weight="bold">
                  {`${stat.correct}/${stat.answered || 0}`}
                </Text>
              </View>
              <Progress
                value={stat.accuracy}
                tone={toneFor(stat.accuracy)}
                style={{ marginTop: 6 }}
              />
              <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>
                {`${stat.accuracy}% · ${stat.totalQuestions} ${t("common.questions")}`}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <RecentAttemptsCard attempts={overview.recentAttempts} />
    </Screen>
  );
}
