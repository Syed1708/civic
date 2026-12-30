import { useRouter } from "expo-router";
import {
  CalendarDays,
  ClipboardCheck,
  Flame,
  LayoutDashboard,
  Repeat2,
  Target,
} from "lucide-react-native";
import { Pressable, RefreshControl, View } from "react-native";

import { RecentAttemptsCard } from "@/components/learn/RecentAttemptsCard";
import { PremiumUpsell } from "@/components/learn/PremiumUpsell";
import { StatCard } from "@/components/learn/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { percent } from "@civic/core";
import { useDashboard } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useSession } from "@/providers/SessionProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function DashboardScreen() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const { user } = useSession();
  const query = useDashboard();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const header = (
    <PageHeader
      icon={<LayoutDashboard size={20} color={colors.accent} />}
      title={user?.name || t("nav.dashboard")}
      subtitle={t("progress.subtitle")}
      actions={
        <Button
          title={t("exam.start")}
          icon={<ClipboardCheck size={16} color="#FFFFFF" />}
          onPress={() => router.push("/exam")}
        />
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

  const { overview, learning, streak, dailyCount, settings, access } = query.data;
  const goalPct = Math.min(100, percent(dailyCount, Math.max(1, settings.dailyGoal)));
  const weakAreas = [...overview.moduleStats]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 2)
    .map((stat) => stat.label);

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
          label={t("progress.accuracy")}
          value={`${overview.overallAccuracy}%`}
          hint={`${overview.distinctSeen} ${t("progress.seen")}`}
        />
        <StatCard
          icon={<Flame size={15} color={colors.accent} />}
          label={t("progress.streak")}
          value={`${streak}`}
          hint={t("progress.days")}
        />
      </View>

      <View style={{ flexDirection: rowDir, gap: 12 }}>
        <StatCard
          icon={<Repeat2 size={15} color={colors.accent} />}
          label={t("progress.due")}
          value={`${overview.dueCount}`}
          hint={t("progress.reviewNow")}
          onPress={() => router.push("/review")}
        />
        <Card style={{ flex: 1, gap: 6, padding: 14 }}>
          <View style={{ flexDirection: rowDir, alignItems: "center", gap: 6 }}>
            <CalendarDays size={15} color={colors.accent} />
            <Text variant="eyebrow" tone="muted" style={{ flex: 1 }}>
              {t("progress.today")}
            </Text>
          </View>
          <View style={{ flexDirection: rowDir, alignItems: "baseline", gap: 4 }}>
            <Text variant="number" style={{ fontSize: 26, lineHeight: 30 }}>
              {dailyCount}
            </Text>
            <Text variant="bodySm" tone="muted">{`/ ${settings.dailyGoal}`}</Text>
          </View>
          <Progress value={goalPct} tone={goalPct >= 100 ? "ok" : "brand"} />
        </Card>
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
            onPress={() => router.push("/modules")}
          >
            <Text variant="caption" tone="accent" weight="semibold">
              {t("nav.modules")}
            </Text>
          </Pressable>
        </View>

        {overview.moduleStats.map((stat, index) => {
          const completion = learning.byModule[stat.code] ?? {
            total: stat.totalQuestions,
            seen: 0,
            mastered: 0,
            percent: 0,
            completedSubmodules: 0,
            totalSubmodules: 0,
            completed: false,
          };

          return (
            <Pressable
              key={stat.code}
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: "/modules/[code]", params: { code: stat.code } })
              }
              style={({ pressed }) => ({
                flexDirection: rowDir,
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.line,
                backgroundColor: pressed ? colors.surfaceMuted : "transparent",
              })}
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
                  <Text
                    variant="caption"
                    weight="semibold"
                    style={{ color: completion.completed ? colors.ok700 : colors.muted }}
                  >
                    {`${completion.percent}%`}
                  </Text>
                </View>
                <Progress
                  value={completion.percent}
                  tone={completion.completed ? "ok" : "brand"}
                  style={{ marginTop: 6 }}
                />
                <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>
                  {`${t("train.questionsMastered", {
                    done: completion.mastered,
                    total: completion.total,
                  })} · ${t("progress.accuracy")} ${stat.accuracy}%`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Card>

      <RecentAttemptsCard attempts={overview.recentAttempts} />

      <Card style={{ gap: 10, padding: 14 }}>
        <Text variant="eyebrow" tone="muted">
          {t("progress.weakAreas")}
        </Text>
        <Text variant="bodySm" tone="inkSoft">
          {weakAreas.length > 0 ? weakAreas.join(" · ") : t("progress.none")}
        </Text>
        <Button
          title={t("progress.reviewNow")}
          variant="outline"
          icon={<Repeat2 size={16} color={colors.inkSoft} />}
          onPress={() => router.push("/review")}
        />
      </Card>
    </Screen>
  );
}
