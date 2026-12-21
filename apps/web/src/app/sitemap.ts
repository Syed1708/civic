import type { MetadataRoute } from "next";
import { EXAM_SLUGS, SEO_LOCALES } from "@/lib/seo-locales";

function baseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = baseUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/premium`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${base}/legal/mentions-legales`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    { url: `${base}/legal/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    {
      url: `${base}/legal/confidentialite`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const publicPaths = [
    { path: "/examen-civique", priority: 0.9, changeFrequency: "monthly" as const },
    ...EXAM_SLUGS.map((slug) => ({
      path: `/examen-civique/${slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
    { path: "/reponses", priority: 0.8, changeFrequency: "monthly" as const },
    ...EXAM_SLUGS.map((slug) => ({
      path: `/reponses/${slug}`,
      priority: 0.9,
      changeFrequency: "weekly" as const,
    })),
    { path: "/ressources", priority: 0.5, changeFrequency: "yearly" as const },
    { path: "/organismes", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/changelog", priority: 0.4, changeFrequency: "monthly" as const },
    { path: "/a-propos", priority: 0.4, changeFrequency: "yearly" as const },
  ];

  for (const item of publicPaths) {
    const languages: Record<string, string> = {};
    for (const locale of SEO_LOCALES) languages[locale] = `${base}/${locale}${item.path}`;
    languages["x-default"] = `${base}/fr${item.path}`;

    for (const locale of SEO_LOCALES) {
      entries.push({
        url: `${base}/${locale}${item.path}`,
        lastModified: now,
        changeFrequency: item.changeFrequency,
        priority: item.priority,
        alternates: { languages },
      });
    }
  }

  return entries;
}
