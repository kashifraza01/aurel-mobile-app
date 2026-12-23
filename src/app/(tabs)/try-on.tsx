import { router, useLocalSearchParams } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import { colors } from "@/design-system";
import { looks, useFrame, usePreferences } from "@/onboarding";
import { WardrobeScreen } from "@/wardrobe-screen";

export default function TryOn() {
  const { style } = useLocalSearchParams<{ style?: string }>();
  const { choices } = usePreferences();
  const { available } = useFrame();
  const [selected, source] =
    looks.find(([name]) => name === style) ??
    looks.find(([name]) => choices.styles.includes(name)) ??
    looks[0];
  return (
    <WardrobeScreen title="TryOn">
      <Image
        accessibilityLabel={`${selected} outfit preview`}
        source={source}
        resizeMode="contain"
        className="w-full rounded-xl bg-surface"
        style={{ height: Math.max(260, available - 360) }}
      />
      <View className="flex-row flex-wrap gap-2">
        {looks.map(([name]) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: name === selected }}
            onPress={() => router.setParams({ style: name })}
            className="min-h-[44px] justify-center rounded-full px-4"
            style={{
              backgroundColor:
                name === selected ? colors.olive : colors.surface,
            }}
          >
            <Text
              className="font-body"
              style={{ color: name === selected ? colors.white : colors.ink }}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </WardrobeScreen>
  );
}
