import type { RecentAttemptPayload } from "@civic/core";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { formatRelative } from "@/lib/format";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function RecentAttemptsCard({ attempts }: { attempts: RecentAttemptPayload[] }) {
  const { t, lang, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  return (
    <Card padded={false} style={{ overflow: "hidden" }}>
      <View
        style={{
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
          paddingHorizontal: 14,
          paddingVertical: 12,
        }}
      >
        <Text variant="eyebrow" tone="muted">
          {t("progress.recent")}
        </Text>
      </View>

      {attempts.length === 0 ? (
        <Text variant="bodySm" tone="muted" align="center" style={{ paddingVertical: 24 }}>
          {t("progress.none")}
        </Text>
      ) : (
        attempts.map((attempt, index) => (
          <Pressable
            key={attempt.id}
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/exam/result/[attemptId]",
                params: { attemptId: attempt.id },
              })
            }
            style={({ pressed }) => ({
              flexDirection: rowDir,
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.line,
              backgroundColor: pressed ? colors.surfaceMuted : "transparent",
            })}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="label" numberOfLines={1}>
                {attempt.examType}
              </Text>
              <Text variant="caption" tone="muted">
                {formatRelative(attempt.startedAt, lang)}
              </Text>
            </View>
            <Badge tone={attempt.passed ? "ok" : "bad"}>
              {`${attempt.score}/${attempt.total}`}
            </Badge>
            <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
              <ChevronRight size={15} color={colors.muted} />
            </View>
          </Pressable>
        ))
      )}
    </Card>
  );
}
