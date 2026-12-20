export function describeDevice(userAgent?: string | null): string | null {
  const ua = userAgent?.trim();
  if (!ua) return null;

  const browser =
    /Edg\//i.test(ua)
      ? "Edge"
      : /OPR\//i.test(ua)
        ? "Opera"
        : /Firefox\//i.test(ua)
          ? "Firefox"
          : /Chrome\//i.test(ua)
            ? "Chrome"
            : /Safari\//i.test(ua)
              ? "Safari"
              : /curl\//i.test(ua)
                ? "curl"
                : /node/i.test(ua)
                  ? "Node"
                  : null;

  const os =
    /Windows NT/i.test(ua)
      ? "Windows"
      : /Android/i.test(ua)
        ? "Android"
        : /iPhone|iPad|iPod/i.test(ua)
          ? "iOS"
          : /Mac OS X/i.test(ua)
            ? "macOS"
            : /Linux/i.test(ua)
              ? "Linux"
              : null;

  const parts = [browser, os].filter(Boolean);
  if (parts.length > 0) return parts.join(" · ");
  return ua.length > 90 ? `${ua.slice(0, 90)}…` : ua;
}
