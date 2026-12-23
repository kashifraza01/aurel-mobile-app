import { router } from "expo-router";
import { ScrollView, View, Text, Image } from "react-native";
import { Button, SectionHeading, Typography } from "@/design-system";
import { Frame, looks, useFrame, usePreferences } from "@/onboarding";

export default function Wardrobe() {
  const { top, bottom } = useFrame();
  const { choices, user, logout } = usePreferences();
  const selectedLooks = looks.filter(([name]) => choices.styles.includes(name));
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
        <Typography>
          {user?.name} · {user?.email}
        </Typography>
        <Image
          source={require("../../assets/onboarding/rack.jpg")}
          className="rounded-2xl"
          style={{ width: "100%", height: 180 }}
        />
        {groups.map(([title, values]) => (
          <View key={title} className="gap-2">
            <SectionHeading>{title}</SectionHeading>
            {title === "Style" && selectedLooks.length > 0 && (
              <View className="flex-row flex-wrap gap-2">
                {selectedLooks.map(([name, source]) => (
                  <Image
                    key={name}
                    source={source}
                    accessibilityLabel={name}
                    className="rounded-lg"
                    style={{ width: 76, height: 76 }}
                  />
                ))}
              </View>
            )}
            <Typography>
              {values.join(" · ") || "No preferences yet"}
            </Typography>
          </View>
        ))}
        <Button
          label="Edit preferences"
          onPress={() => router.replace("/onboarding/style")}
        />
        <Button label="Log out" variant="outline" onPress={logout} />
      </ScrollView>
    </Frame>
  );
}
