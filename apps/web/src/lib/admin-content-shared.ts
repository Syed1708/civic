export const MODULE_ICONS = ["Scale", "Landmark", "ShieldCheck", "BookOpen", "Home"] as const;

export type ModuleIconName = (typeof MODULE_ICONS)[number];

export type ModuleFormLang = "fr" | "bn" | "en" | "ar";

export interface ModuleFormValues {
  code: string;
  order: number;
  icon: string;
  color: string;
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
