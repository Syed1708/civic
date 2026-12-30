import { useRouter } from "expo-router";
import { BookOpen, ChevronRight, Clock, FileText, Lock } from "lucide-react-native";
import { Pressable, RefreshControl, View } from "react-native";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ModuleIcon } from "@/components/ui/ModuleIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useTheoryCatalog } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export default function TheoryScreen() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useTheoryCatalog();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const total = query.data
    ? query.data.modules.reduce((sum, mod) => sum + mod.entries.length, 0)
    : 0;

  const header = (
    <PageHeader
      icon={<FileText size={20} color={colors.accent} />}
      title={t("theory.title")}
      subtitle={t("theory.subtitle")}
      actions={
        total > 0 ? (
          <Badge tone="brand">{t("theory.sheets", { count: total })}</Badge>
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

  const { modules, access } = query.data;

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
        <EmptyState
          icon={<FileText size={24} color={colors.accent} />}
          title={t("nav.theory")}
          body={t("theory.empty")}
        />
      ) : null}

      {modules.map((mod) => {
        const locked = access.accessible[mod.code] === false;
        return (
          <Card key={mod.code} padded={false} style={{ overflow: "hidden" }}>
            <View
              style={{
                flexDirection: rowDir,
                alignItems: "center",
                gap: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            >
              <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="h3">{mod.label}</Text>
                <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
                  {mod.description}
                </Text>
              </View>
              {locked ? (
                <Badge tone="brand" icon={<Lock size={10} color={colors.accent} />}>
                  {t("premium.badge")}
                </Badge>
              ) : (
                <Badge tone="neutral">{t("theory.sheets", { count: mod.entries.length })}</Badge>
              )}
            </View>

            {mod.entries.map((entry, index) => (
              <Pressable
                key={`${mod.code}-${entry.submoduleCode}`}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/modules/[code]/theory/[submodule]",
                    params: { code: mod.code, submodule: entry.submoduleCode },
                  })
                }
                style={({ pressed }) => ({
                  flexDirection: rowDir,
                  alignItems: "flex-start",
                  gap: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: colors.line,
                  backgroundColor: pressed ? colors.surfaceMuted : "transparent",
                })}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: radius.lg,
                    backgroundColor: colors.brand50,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <BookOpen size={16} color={colors.accent} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="eyebrow" tone="muted">
                    {entry.submoduleLabel}
                  </Text>
                  <Text variant="label" style={{ marginTop: 2 }}>
                    {entry.title}
                  </Text>
                  {entry.readingMinutes != null ? (
                    <View
                      style={{
                        flexDirection: rowDir,
                        alignItems: "center",
                        gap: 4,
                        marginTop: 4,
                      }}
                    >
                      <Clock size={12} color={colors.muted} />
                      <Text variant="caption" tone="muted">
                        {`${entry.readingMinutes} ${t("common.min")}`}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
                  <ChevronRight size={16} color={colors.muted} />
                </View>
              </Pressable>
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}
