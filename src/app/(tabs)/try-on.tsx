import { router, useLocalSearchParams } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import { Button, colors } from "@/design-system";
import { looks, useFrame, usePreferences } from "@/onboarding";
import { WardrobeScreen } from "@/wardrobe-screen";
import { useCloset } from "@/use-closet";
import { useSelection } from "@/wardrobe/selection";
import { TryOnStrip } from "@/wardrobe/try-on";
import { Piece } from "@/wardrobe/piece";
import { photo } from "@/wardrobe/products";

export default function TryOn() {
  const { loading, error, refresh } = useCloset();
  const { outfit, selected: ids } = useSelection();
  const { style } = useLocalSearchParams<{ style?: string }>();
  const { choices } = usePreferences();
  const { available } = useFrame();
  const [selected, source] =
    looks.find(([name]) => name === style) ??
    looks.find(([name]) => choices.styles.includes(name)) ??
    looks[0];
  return (
    <WardrobeScreen title="Virtual Try-On">
      {ids.length > 0 && error && (
        <Button label="Retry loading outfit" onPress={refresh} />
      )}
      {ids.length > 0 && loading && !outfit.length && (
        <Text className="font-body text-ink">Loading outfit…</Text>
      )}
      {!!outfit.length && (
        <>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {outfit.map((item) => (
              <View
                key={item.id}
                className="w-[48%] bg-surface rounded-xl p-3 gap-2"
              >
                <View style={{ aspectRatio: 1 }}>
                  <Piece
                    key={photo(item, "front")}
                    uri={photo(item, "front")}
                  />
                </View>
                <Text className="font-body text-ink">{item.name}</Text>
              </View>
            ))}
          </View>
          <TryOnStrip review />
          <Text className="font-display text-ink text-[28px]">
            Style inspiration
          </Text>
        </>
      )}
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
