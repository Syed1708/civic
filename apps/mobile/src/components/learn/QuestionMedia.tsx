import type { Lang, MediaAsset } from "@civic/core";
import { resolve } from "@civic/core";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Image } from "expo-image";
import { VideoView, useVideoPlayer } from "expo-video";
import { PauseCircle, PlayCircle } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { absoluteUrl } from "@/lib/api";
import { useMediaHeaders } from "@/lib/media";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

function VideoBlock({
  uri,
  headers,
  borderColor,
}: {
  uri: string;
  headers?: Record<string, string>;
  borderColor: string;
}) {
  const player = useVideoPlayer({ uri, headers }, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      style={{
        width: "100%",
        height: 220,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor,
        overflow: "hidden",
      }}
    />
  );
}

function AudioBlock({
  uri,
  headers,
  alt,
}: {
  uri: string;
  headers?: Record<string, string>;
  alt: string;
}) {
  const { colors } = useTheme();
  const player = useAudioPlayer({ uri, headers });
  const status = useAudioPlayerStatus(player);
  const playing = Boolean(status?.playing);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={alt || undefined}
      onPress={() => {
        if (playing) player.pause();
        else player.play();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
      }}
    >
      {playing ? (
        <PauseCircle size={26} color={colors.accent} />
      ) : (
        <PlayCircle size={26} color={colors.accent} />
      )}
      <Text variant="bodySm" style={{ flex: 1 }}>
        {alt || "Audio"}
      </Text>
    </Pressable>
  );
}

export function QuestionMedia({ media, lang }: { media: MediaAsset[]; lang: Lang }) {
  const { colors } = useTheme();
  const headers = useMediaHeaders();

  if (!media.length) return null;

  return (
    <View style={{ marginTop: 10, gap: 10 }}>
      {media.map((asset) => {
        if (asset.kind === "TEXT") {
          const text = resolve(asset.text ?? asset.alt, lang);
          if (!text) return null;
          return (
            <View
              key={asset.id}
              style={{
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.lg,
                paddingHorizontal: 12,
                paddingVertical: 10,
              }}
            >
              <Text lang={lang} variant="bodySm">
                {text}
              </Text>
            </View>
          );
        }

        const uri = absoluteUrl(asset.url);
        if (!uri) return null;
        const alt = resolve(asset.alt, lang) || "";

        if (asset.kind === "IMAGE") {
          return (
            <Image
              key={asset.id}
              source={{ uri, headers }}
              style={{
                width: "100%",
                height: 220,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.line,
              }}
              contentFit="contain"
              accessibilityLabel={alt || undefined}
              transition={150}
            />
          );
        }

        if (asset.kind === "VIDEO") {
          return (
            <VideoBlock
              key={asset.id}
              uri={uri}
              headers={headers}
              borderColor={colors.line}
            />
          );
        }

        return <AudioBlock key={asset.id} uri={uri} headers={headers} alt={alt} />;
      })}
    </View>
  );
}
