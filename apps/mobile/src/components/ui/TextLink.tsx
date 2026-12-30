import { Pressable, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import { Text } from "./Text";

export function TextLink({
  label,
  onPress,
  align = "center",
  style,
  textStyle,
}: {
  label: string;
  onPress: () => void;
  align?: TextStyle["textAlign"];
  style?: StyleProp<ViewStyle>;
  textStyle?: TextStyle;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [{ alignSelf: "center", opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Text variant="label" tone="accent" align={align} style={textStyle}>
        {label}
      </Text>
    </Pressable>
  );
}
