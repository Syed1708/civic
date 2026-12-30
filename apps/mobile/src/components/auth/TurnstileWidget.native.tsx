import { useMemo } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { getApiUrl } from "@/lib/api";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import type { TurnstileWidgetProps } from "./TurnstileWidget";

function widgetBaseUrl(): string {
  try {
    const url = new URL(getApiUrl());
    if (url.protocol === "https:") return url.origin;
  } catch {
    // Fall through to a safe HTTPS origin so Turnstile is not blocked as mixed content.
  }
  return "https://localhost";
}

function buildHtml(siteKey: string, dark: boolean): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html, body { margin: 0; padding: 0; background: transparent; }
  #widget { display: flex; justify-content: center; }
</style>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
</head>
<body>
<div id="widget"></div>
<script>
  function send(payload) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(payload)); } catch (e) {}
  }
  function init() {
    if (!window.turnstile) { setTimeout(init, 150); return; }
    try {
      window.turnstile.render("#widget", {
        sitekey: ${JSON.stringify(siteKey)},
        theme: ${JSON.stringify(dark ? "dark" : "light")},
        callback: function (token) { send({ type: "token", token: token }); },
        "expired-callback": function () { send({ type: "expired" }); },
        "timeout-callback": function () { send({ type: "expired" }); },
        "error-callback": function () { send({ type: "error" }); }
      });
    } catch (e) {
      send({ type: "error" });
    }
  }
  init();
</script>
</body>
</html>`;
}

export function TurnstileWidget({ siteKey, onToken }: TurnstileWidgetProps) {
  const { isDark } = useTheme();
  const html = useMemo(() => buildHtml(siteKey, isDark), [siteKey, isDark]);

  return (
    <View
      style={{
        height: 76,
        borderRadius: radius.lg,
        overflow: "hidden",
        backgroundColor: "transparent",
      }}
    >
      <WebView
        originWhitelist={["*"]}
        source={{ html, baseUrl: widgetBaseUrl() }}
        onMessage={(event) => {
          try {
            const payload = JSON.parse(event.nativeEvent.data) as {
              type?: string;
              token?: string;
            };
            if (payload.type === "token" && payload.token) onToken(payload.token);
            else onToken(null);
          } catch {
            onToken(null);
          }
        }}
        onError={() => onToken(null)}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        androidLayerType="hardware"
        style={{ flex: 1, backgroundColor: "transparent" }}
        containerStyle={{ backgroundColor: "transparent" }}
      />
    </View>
  );
}
