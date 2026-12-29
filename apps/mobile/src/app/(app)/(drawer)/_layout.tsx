import { Drawer } from "expo-router/drawer";

import { DrawerHeader } from "@/components/layout/DrawerHeader";
import { LearnerDrawer } from "@/components/layout/LearnerDrawer";
import { LEARNER_NAV } from "@/components/layout/nav-items";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function DrawerLayout() {
  const { colors } = useTheme();
  const { t } = useLang();

  return (
    <Drawer
      drawerContent={(props) => <LearnerDrawer {...props} />}
      screenOptions={{
        header: () => <DrawerHeader />,
        drawerType: "front",
        drawerStyle: { backgroundColor: colors.surface, width: 292 },
        overlayColor: "rgba(15, 10, 7, 0.45)",
        sceneStyle: { backgroundColor: colors.canvas },
        swipeEdgeWidth: 48,
      }}
    >
      {LEARNER_NAV.map((item) => (
        <Drawer.Screen
          key={item.route}
          name={item.route}
          options={{ title: t(item.labelKey) }}
        />
      ))}
    </Drawer>
  );
}
