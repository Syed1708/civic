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
};

export default nextConfig;
