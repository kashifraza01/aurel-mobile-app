import { useColors } from "@/appearance";
import { router } from "expo-router";
import { ArrowRight, Check, Heart, Plus, X } from "lucide-react-native";
import { FlatList, Pressable, Text, View } from "react-native";
import type { Product } from "@/closet-api";

import { photo } from "./products";
import { Piece } from "./piece";
import { useSelection } from "./selection";

export function ItemAction({
  item,
  favorite = false,
  full = false,
}: {
  item: Product;
  favorite?: boolean;
  full?: boolean;
}) {
  const colors = useColors();
  const { ready, favorites, selected, toggle } = useSelection();
  const active = (favorite ? favorites : selected).includes(item.id);
  const target = favorite ? "favorites" : "Virtual Try-On";
  const Icon = favorite ? Heart : active ? Check : Plus;
  const solid = !favorite && (active || full);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        active
          ? "Remove " + item.name + " from " + target
          : "Add " + item.name + " to " + target
      }
      accessibilityState={{ selected: active }}
      disabled={!ready}
      onPress={() => toggle(favorite ? "favorites" : "selected", item.id)}
      className="min-w-[44px] min-h-[44px] items-center justify-center"
    >
      <View
        className={
          full
            ? "w-full rounded-xl flex-row items-center justify-center gap-2 py-3"
            : "w-8 h-8 rounded-full items-center justify-center"
        }
        style={{ backgroundColor: solid ? colors.olive : colors.cream }}
      >
        <Icon
          size={20}
          strokeWidth={1.7}
          color={solid ? colors.cream : colors.ink}
          fill={favorite && active ? colors.ink : "none"}
        />
        {full && (
          <Text
            className="font-body text-[16px]"
            style={{
              color: solid ? colors.cream : colors.ink,
              flexShrink: 1,
              textAlign: "center",
            }}
          >
            {active ? "Remove from Virtual Try-On" : "Add to Virtual Try-On"}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

export function TryOnStrip({
  onReview,
  review = false,
}: {
  onReview?: () => void;
  review?: boolean;
}) {
  const colors = useColors();
  const { outfit, toggle } = useSelection();
  if (!outfit.length) return null;
  return (
    <View className="border-t border-line bg-cream pb-2">
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          onReview?.();
          router.navigate(review ? "/closet" : "/try-on");
        }}
        className="flex-row items-center justify-between min-h-[44px] px-4"
      >
        <Text className="font-strong text-ink">
          {review ? "Outfit" : "Virtual Try-On"} ({outfit.length})
        </Text>
        <View className="flex-row items-center gap-1">
          <Text className="font-body text-olive">
            {review ? "Edit in Closet" : "Review"}
          </Text>
          <ArrowRight size={17} color={colors.olive} />
        </View>
      </Pressable>
      <FlatList
        horizontal
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
        data={outfit}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Remove " + item.name + " from Virtual Try-On"}
            onPress={() => toggle("selected", item.id)}
            className="w-[70px] h-[70px] p-2 bg-surface rounded-xl"
          >
            <View className="flex-1">
              <Piece key={photo(item, "front")} uri={photo(item, "front")} />
            </View>
            <View className="absolute top-0 right-0 rounded-full bg-olive p-1">
              <X size={13} color={colors.cream} />
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
