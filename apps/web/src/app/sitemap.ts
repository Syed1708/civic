import type { MetadataRoute } from "next";
import { EXAM_SLUGS, SEO_LOCALES } from "@/lib/seo-locales";
import { getSiteSettings } from "@/lib/site-settings";
import { publicPagesFromSettings } from "@/lib/public-pages";

export const dynamic = "force-dynamic";

function baseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  const now = new Date();
  const site = await getSiteSettings();
  const pages = publicPagesFromSettings(site);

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
    {
      path: "/examen-civique",
      page: "examGuide" as const,
      priority: 0.9,
      changeFrequency: "monthly" as const,
    },
    ...EXAM_SLUGS.map((slug) => ({
      path: `/examen-civique/${slug}`,
      page: "examGuide" as const,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
    {
      path: "/reponses",
      page: "answers" as const,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    },
    ...EXAM_SLUGS.map((slug) => ({
      path: `/reponses/${slug}`,
      page: "answers" as const,
      priority: 0.9,
      changeFrequency: "weekly" as const,
    })),
    {
      path: "/ressources",
      page: "resources" as const,
      priority: 0.5,
      changeFrequency: "yearly" as const,
    },
    {
      path: "/organismes",
      page: "organismes" as const,
      priority: 0.6,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/changelog",
      page: "changelog" as const,
      priority: 0.4,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/a-propos",
      page: "about" as const,
      priority: 0.4,
      changeFrequency: "yearly" as const,
    },
  ].filter((item) => pages[item.page]);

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
