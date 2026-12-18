export const MODULE_ICONS = ["Scale", "Landmark", "ShieldCheck", "BookOpen", "Home"] as const;

export type ModuleIconName = (typeof MODULE_ICONS)[number];

export type ModuleFormLang = "fr" | "bn" | "en" | "ar";

export interface ModuleFormValues {
  code: string;
  order: number;
  icon: string;
  color: string;
  isPremium: boolean;
  label: Record<ModuleFormLang, string>;
  description: Record<ModuleFormLang, string>;
  examTypeIds: string[];
}

const EMPTY_LANG = { fr: "", bn: "", en: "", ar: "" } as const;

export function emptyModuleValues(order: number): ModuleFormValues {
  return {
    code: "",
    order,
    icon: "BookOpen",
    color: "#c2410c",
    isPremium: false,
    label: { ...EMPTY_LANG },
    description: { ...EMPTY_LANG },
    examTypeIds: [],
  };
}

export interface SubmoduleFormValues {
  moduleId: string;
  code: string;
  order: number;
  examQuota: number;
  label: Record<ModuleFormLang, string>;
  description: string;
}

export function emptySubmoduleValues(moduleId: string, order: number): SubmoduleFormValues {
  return {
    moduleId,
    code: "",
    order,
    examQuota: 0,
    label: { ...EMPTY_LANG },
    description: "",
  };
}

/**
 * Rich text from the editor yields `<p></p>` for empty content. Treat that,
 * whitespace and media-free markup as empty.
 */
export function isRichTextEmpty(html?: string | null): boolean {
  if (!html) return true;
  if (/<(img|video|audio|iframe|hr)\b/i.test(html)) return false;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length === 0;
}
