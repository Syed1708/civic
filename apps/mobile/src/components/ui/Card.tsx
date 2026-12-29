import type { ReactNode } from "react";
import { View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

export interface CardProps extends ViewProps {
  children?: ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, padded = true, style, ...rest }: CardProps) {
  const { colors, shadow } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          borderWidth: 1,
          borderRadius: radius.card,
          ...shadow.card,
        },
        padded ? { padding: spacing.lg + 2 } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}
