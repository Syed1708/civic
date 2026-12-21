import type { MetadataRoute } from "next";

function baseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api",
        "/dashboard",
        "/modules",
        "/theory",
        "/practice",
        "/review",
        "/exam",
        "/progress",
        "/settings",
        "/invoices",
      ],
    },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
