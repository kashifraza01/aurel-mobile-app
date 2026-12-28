import { useColors } from "@/appearance";
import "../global.css";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { AurelTheme, Button } from "@/design-system";
import { ProfileProvider, usePreferences } from "@/onboarding";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AurelTheme>
        <ProfileProvider>
          <Routes />
        </ProfileProvider>
      </AurelTheme>
    </GestureHandlerRootView>
  );
}
function Routes() {
  const colors = useColors();
  const { loading, failed, reload, logout, user, editing } = usePreferences();
  if (loading || failed)
    return (
      <View className="flex-1 justify-center px-7 gap-4">
        {loading ? (
          <ActivityIndicator color={colors.olive} />
        ) : (
          <>
            <Text className="font-body text-ink text-center">
              Couldn’t open your wardrobe. Check your connection.
            </Text>
            <Button label="Try again" onPress={reload} />
            <Button label="Log out" variant="outline" onPress={logout} />
          </>
        )}
      </View>
    );
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
      <Stack.Protected guard={!!user && (!user.preferences || editing)}>
        <Stack.Screen name="onboarding/[step]" />
      </Stack.Protected>
      <Stack.Protected guard={!!user?.preferences && !editing}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="wardrobe" />
      </Stack.Protected>
    </Stack>
  );
}
