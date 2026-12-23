import { router } from "expo-router";
import { ScrollView, View, Text, Image } from "react-native";
import { Button, SectionHeading, Typography } from "@/design-system";
import { Frame, useFrame, usePreferences } from "@/onboarding";

export default function Wardrobe() {
  const { top, bottom } = useFrame();
  const { choices } = usePreferences();
  const groups = [
    ["Style", choices.styles],
    ["Color palette", choices.palette],
    ["Occasions", choices.occasions],
  ] as const;
  return (
    <Frame>
      <ScrollView
        contentContainerStyle={{
          paddingTop: top + 20,
          paddingBottom: bottom,
          paddingHorizontal: 22,
          gap: 24,
        }}
      >
        <Text className="font-display text-ink text-[42px]">My wardrobe</Text>
        <Image
          source={require("../../assets/onboarding/rack.jpg")}
          className="rounded-2xl"
          style={{ width: "100%", height: 180 }}
        />
        {groups.map(([title, values]) => (
          <View key={title} className="gap-2">
            <SectionHeading>{title}</SectionHeading>
            <Typography>
              {values.join(" · ") || "No preferences yet"}
            </Typography>
          </View>
        ))}
        <Button
          label="Edit preferences"
          onPress={() => router.replace("/onboarding/style")}
        />
        <Button
          label="Back to welcome"
          variant="outline"
          onPress={() => router.dismissTo("/")}
        />
      </ScrollView>
    </Frame>
  );
}
