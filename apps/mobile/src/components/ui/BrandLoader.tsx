import { useEffect, useRef } from "react";
import { Animated, Easing, Text as RNText, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

import { Text } from "./Text";

export function CivicMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M4 5.5h16M12 5.5V19M8 19h8M6.5 9.5h11"
        stroke="#FFFFFF"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function BrandLoader({ label, ready = true }: { label?: string; ready?: boolean }) {
  const { colors } = useTheme();
  const { t } = useLang();
  const spin = useRef(new Animated.Value(0)).current;
  const text = label ?? t("common.loading");

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={text}
      style={{
        flex: 1,
        backgroundColor: colors.canvas,
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
      }}
    >
      <View style={{ width: 132, height: 132, alignItems: "center", justifyContent: "center" }}>
        <View
          style={{
            position: "absolute",
            width: 132,
            height: 132,
            borderRadius: 66,
            borderWidth: 3,
            borderColor: colors.brand100,
          }}
        />
        <Animated.View
          style={{
            position: "absolute",
            width: 132,
            height: 132,
            borderRadius: 66,
            borderWidth: 3,
            borderColor: "transparent",
            borderTopColor: colors.primary,
            borderRightColor: colors.accent,
            transform: [{ rotate }],
          }}
        />
        <View
          style={{
            width: 86,
            height: 86,
            borderRadius: 26,
            backgroundColor: colors.brand700,
            borderWidth: 1,
            borderColor: colors.brand900,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            shadowColor: colors.brand900,
            shadowOpacity: 0.28,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 8 },
            elevation: 8,
          }}
        >
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "50%",
              backgroundColor: "rgba(255,255,255,0.09)",
            }}
          />
          <CivicMark size={48} />
        </View>
      </View>

      <View style={{ alignItems: "center", gap: 6 }}>
        {ready ? (
          <Text
            lang="fr"
            variant="display"
            style={{ fontSize: 36, lineHeight: 42, letterSpacing: -0.5 }}
          >
            Civic
          </Text>
        ) : (
          <RNText
            style={{
              fontSize: 36,
              lineHeight: 42,
              letterSpacing: -0.5,
              fontWeight: "700",
              color: colors.ink,
            }}
          >
            Civic
          </RNText>
        )}
        {ready ? (
          <Text variant="caption" tone="muted">
            {text}
          </Text>
        ) : (
          <RNText style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>{text}</RNText>
        )}
      </View>
    </View>
  );
}
