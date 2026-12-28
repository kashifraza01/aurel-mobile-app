import { useColors } from "@/appearance";
import { Tabs } from "expo-router";
import {
  House,
  Shirt,
  ScanLine,
  UserRound,
  Sparkles,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePreferences } from "@/onboarding";
import { SelectionProvider } from "@/wardrobe/selection";

const tabs = [
  { name: "home", title: "Home", icon: House },
  { name: "closet", title: "Closet", icon: Shirt },
  { name: "try-on", title: "TryOn", icon: ScanLine },
  { name: "style-me", title: "Style Me", icon: Sparkles },
  { name: "profile", title: "Profile", icon: UserRound },
] as const;

export default function TabLayout() {
  const colors = useColors();
  const bottom = Math.max(8, useSafeAreaInsets().bottom);
  const { user } = usePreferences();
  if (!user) return null;
  return (
    <SelectionProvider key={user.email} account={user.email}>
      <Tabs
        backBehavior="firstRoute"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.olive,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelPosition: "below-icon",
          tabBarLabelStyle: { fontFamily: "AurelSans", fontSize: 12 },
          tabBarStyle: {
            backgroundColor: colors.cream,
            borderTopColor: colors.line,
            height: 62 + bottom,
            paddingTop: 6,
            paddingBottom: bottom,
            elevation: 0,
          },
        }}
      >
        {tabs.map(({ name, title, icon: Icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ focused, color }) => (
                <Icon
                  size={24}
                  color={color}
                  strokeWidth={focused ? 2.4 : 1.6}
                />
              ),
            }}
          />
        ))}
      </Tabs>
    </SelectionProvider>
  );
}
