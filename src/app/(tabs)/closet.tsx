import { router } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import { Button, Typography } from "@/design-system";
import { looks, usePreferences } from "@/onboarding";
import { WardrobeScreen } from "@/wardrobe-screen";

export default function Closet() {
  const { choices, edit } = usePreferences();
  const saved = looks.filter(([name]) => choices.styles.includes(name));
  return (
    <WardrobeScreen title="My closet">
      <Typography>
        {saved.length
          ? "Select a saved style to preview it in TryOn."
          : "Choose a style to start your collection."}
      </Typography>
      <View className="flex-row flex-wrap justify-between gap-y-5">
        {saved.map(([style, source]) => (
          <Pressable
            key={style}
            accessibilityRole="link"
            accessibilityLabel={`Preview ${style} in TryOn`}
            className="w-[48%] gap-2 active:opacity-75"
            onPress={() =>
              router.navigate({ pathname: "/try-on", params: { style } })
            }
          >
            <Image
              source={source}
              className="w-full rounded-xl"
              style={{ aspectRatio: 0.7 }}
            />
            <Text className="font-display text-ink text-[24px]">{style}</Text>
          </Pressable>
        ))}
      </View>
      <Button label="Choose styles" variant="outline" onPress={edit} />
    </WardrobeScreen>
  );
}
