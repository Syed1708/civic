import { Lock } from "lucide-react-native";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function AuthBlockedCard({
  body,
  actionLabel,
  onAction,
}: {
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 20, gap: 12 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: colors.brand200,
          backgroundColor: colors.brand50,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Lock size={22} color={colors.accent} />
      </View>
      <Text variant="bodySm" tone="muted" align="center">
        {body}
      </Text>
      <Button title={actionLabel} size="lg" fullWidth onPress={onAction} />
    </Card>
  );
}
