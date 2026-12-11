export const MODULE_ICONS = ["Scale", "Landmark", "ShieldCheck", "BookOpen", "Home"] as const;

export type ModuleIconName = (typeof MODULE_ICONS)[number];
