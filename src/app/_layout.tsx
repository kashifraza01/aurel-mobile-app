import "../global.css";
import { Stack } from "expo-router";
import { AurelTheme } from "@/design-system";
import { ProfileProvider } from "@/onboarding";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <AurelTheme>
      <StatusBar style="dark" />
      <ProfileProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </ProfileProvider>
    </AurelTheme>
  );
}
