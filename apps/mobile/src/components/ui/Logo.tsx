import { Landmark } from "lucide-react-native";
import { View } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

import { Text } from "./Text";

export function Logo({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <View
      style={{
        flexDirection: dir === "rtl" ? "row-reverse" : "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: colors.brand700,
          borderWidth: 1,
          borderColor: colors.brand900,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Landmark size={19} color="#FFFFFF" strokeWidth={2} />
      </View>
      {compact ? null : (
        <Text lang="fr" variant="h1" style={{ fontSize: 23, lineHeight: 26 }}>
          Civic
        </Text>
      )}
    </View>
  );
}
