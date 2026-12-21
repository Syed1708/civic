import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@civic/core", "@civic/db", "@civic/i18n"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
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
