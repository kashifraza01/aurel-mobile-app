import { router } from "expo-router";
import { Image, Text, View } from "react-native";
import { Button, SectionHeading, Typography } from "@/design-system";
import { usePreferences } from "@/onboarding";
import { WardrobeScreen } from "@/wardrobe-screen";

export default function Home() {
  const { user, choices } = usePreferences();
  const firstName =
    user?.name !== user?.email && user?.name.trim().split(/\s+/)[0];
  return (
    <WardrobeScreen
      title={firstName ? `Hello, ${firstName}.` : "Welcome back."}
    >
      <Image
        source={require("../../../assets/onboarding/rail.png")}
        className="w-full rounded-2xl"
        style={{ aspectRatio: 1.5 }}
      />
      <View className="gap-2">
        <SectionHeading>Your style</SectionHeading>
        <Text className="text-ink font-display text-[30px]">
          {choices.styles.join(" · ") || "Discover a new look"}
        </Text>
        {!!choices.occasions.length && (
          <Typography>
            For {choices.occasions.join(", ").toLowerCase()}
          </Typography>
        )}
      </View>
      <Button
        label="Open my closet"
        onPress={() => router.navigate("/closet")}
      />
    </WardrobeScreen>
  );
}
