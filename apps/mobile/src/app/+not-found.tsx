import { useRouter } from "expo-router";
import { Compass } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function NotFoundScreen() {
  const { t } = useLang();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: "center" }}>
      <EmptyState
        icon={<Compass size={26} color={colors.accent} />}
        title="404"
        body={t("common.error")}
      >
        <Button title={t("common.back")} variant="outline" fullWidth onPress={() => router.back()} />
      </EmptyState>
    </Screen>
  );
}
