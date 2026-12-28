import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.googleusercontent.com",
      "font-src 'self' data:",
      "connect-src 'self' ws: wss: https://challenges.cloudflare.com",
      "frame-src https://challenges.cloudflare.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@civic/core", "@civic/db", "@civic/i18n"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      { source: "/examen-civique", destination: "/fr/examen-civique", permanent: false },
      { source: "/examen-civique/:exam", destination: "/fr/examen-civique/:exam", permanent: false },
      { source: "/reponses", destination: "/fr/reponses", permanent: false },
      { source: "/reponses/:exam", destination: "/fr/reponses/:exam", permanent: false },
      { source: "/ressources", destination: "/fr/ressources", permanent: false },
      { source: "/organismes", destination: "/fr/organismes", permanent: false },
      { source: "/changelog", destination: "/fr/changelog", permanent: false },
      { source: "/a-propos", destination: "/fr/a-propos", permanent: false },
      { source: "/tarifs", destination: "/premium", permanent: false },
    ];
  },
};

export default nextConfig;
