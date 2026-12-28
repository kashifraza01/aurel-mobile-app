import { Image } from "expo-image";
import { useColors } from "@/appearance";
import { router } from "expo-router";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react-native";
import { useState, useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button, SectionHeading, Typography } from "@/design-system";
import { Frame, looks, useFrame, usePreferences } from "@/onboarding";
import type { Product } from "@/closet-api";
import { useCloset } from "@/use-closet";
import { Piece } from "@/wardrobe/piece";
import { isAccessory, photo, productName } from "@/wardrobe/products";
import { useSelection } from "@/wardrobe/selection";
import { ItemAction, TryOnStrip } from "@/wardrobe/try-on";
import { Detail } from "@/wardrobe/wardrobe";
import { DeleteButton, DeletePieces } from "@/wardrobe/delete-pieces";

const categories = [
  "All",
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Accessories",
  "Other",
];

function category(item: Product) {
  if (isAccessory(item)) return "Accessories";
  const text = (item.category + " " + item.name).replaceAll("_", " ");
  if (/\b(outerwear|jackets?|coats?|blazers?|parkas?)\b/i.test(text))
    return "Outerwear";
  if (/\b(dress(es)?|sundresses|sundress|gowns?|jumpsuits?)\b/i.test(text))
    return "Dresses";
  if (
    /\b(bottoms?|trousers?|pants?|skirts?|jeans?|shorts|leggings|denim)\b/i.test(
      text,
    )
  )
    return "Bottoms";
  if (
    /\b(tops?|shirts?|tshirts?|tees?|blouses?|sweaters?|hoodies|hoodie|knitwear|cardigans?|sweatshirts?|tanks?)\b/i.test(
      text,
    )
  )
    return "Tops";
  return "Other";
}

function addItem() {
  router.navigate({ pathname: "/home", params: { add: "1" } });
}

function Card({ item, open }: { item: Product; open: () => void }) {
  const uri = photo(item, "front");
  return (
    <View className="w-[48.7%] rounded-xl bg-surface">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"View " + productName(item)}
        onPress={open}
        className="px-3 pt-3 pb-2 gap-2"
      >
        <View style={{ aspectRatio: 1 }}>
          <Piece key={uri} uri={uri} shadow />
        </View>
        <Text
          numberOfLines={1}
          className="font-body text-ink text-[15px] pr-8 leading-[24px]"
        >
          {item.name}
        </Text>
      </Pressable>
      <View className="absolute top-0 right-0">
        <ItemAction item={item} favorite />
      </View>
      <View className="absolute bottom-0 right-0">
        <ItemAction item={item} />
      </View>
    </View>
  );
}

function SavedStyles() {
  const { choices, edit } = usePreferences();
  return (
    <View className="gap-4 mt-4">
      <SectionHeading>Saved styles</SectionHeading>
      <View className="flex-row flex-wrap gap-3">
        {looks
          .filter(([name]) => choices.styles.includes(name))
          .map(([style, source]) => (
            <Pressable
              accessibilityRole="link"
              key={style}
              accessibilityLabel={"Preview " + style + " in TryOn"}
              onPress={() =>
                router.navigate({ pathname: "/try-on", params: { style } })
              }
            >
              <Image
                source={source}
                style={{ width: 92, height: 128 }}
                className="rounded-xl"
              />
              <Typography>{style}</Typography>
            </Pressable>
          ))}
      </View>
      <Button label="Choose styles" variant="outline" onPress={edit} />
    </View>
  );
}

export default function Closet() {
  const colors = useColors();
  const { top } = useFrame();
  const { items, loading, error, refresh } = useCloset();
  const { favorites } = useSelection();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [filters, setFilters] = useState(false);
  const [liked, setLiked] = useState(false);
  const [alpha, setAlpha] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const current = items.find((item) => item.id === preview);
  const needle = query.trim().toLowerCase();
  const visible = useMemo(() => {
    const saved = new Set(favorites);
    const matches = items.filter(
      (item) =>
        (!liked || saved.has(item.id)) &&
        (group === "All" || category(item) === group) &&
        (!needle ||
          [productName(item), item.category, category(item)]
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );
    if (alpha) matches.sort((a, b) => a.name.localeCompare(b.name));
    return matches;
  }, [items, favorites, liked, group, needle, alpha]);

  function chip(label: string, active: boolean, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        key={label}
        onPress={press}
        hitSlop={3}
        className="rounded-full px-3 min-h-[37px] justify-center border"
        style={{
          backgroundColor: active ? colors.olive : colors.cream,
          borderColor: active ? colors.olive : colors.line,
        }}
      >
        <Text
          className="font-body"
          style={{ color: active ? colors.cream : colors.ink }}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <Frame>
      <FlatList
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        style={{ flex: 1 }}
        data={visible}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{
          justifyContent: "space-between",
          marginBottom: 12,
        }}
        contentContainerStyle={{
          paddingTop: top + 8,
          paddingHorizontal: 14,
          paddingBottom: 26,
        }}
        refreshing={loading && items.length > 0}
        onRefresh={refresh}
        ListHeaderComponent={
          <View className="gap-3 mb-4 px-1">
            <View className="flex-row items-center gap-1">
              <Text
                accessibilityRole="header"
                className="flex-1 font-display text-ink text-[40px]"
              >
                Closet
              </Text>
              {!!items.length && (
                <DeleteButton onPress={() => setDeleting(true)} />
              )}
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Add outfit"
                onPress={addItem}
                className="w-11 h-11 items-center justify-center"
              >
                <Plus color={colors.ink} size={27} strokeWidth={1.5} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Closet filters"
                accessibilityState={{ expanded: filters }}
                onPress={() => setFilters(!filters)}
                className="w-11 h-11 items-center justify-center"
              >
                <SlidersHorizontal
                  color={colors.ink}
                  size={24}
                  strokeWidth={1.6}
                />
                {(liked || alpha) && (
                  <View className="absolute right-1 top-1 rounded-full bg-olive w-2 h-2" />
                )}
              </Pressable>
            </View>
            <View className="bg-surface rounded-2xl min-h-[46px] pl-4 flex-row items-center gap-3">
              <Search size={21} color={colors.ink} strokeWidth={1.6} />
              <TextInput
                accessibilityLabel="Search closet"
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                placeholderTextColor={colors.muted}
                placeholder={
                  "Search " +
                  items.length +
                  (items.length === 1 ? " piece" : " pieces")
                }
                className="flex-1 font-body text-ink text-[16px] min-h-[46px]"
              />
              {!!query && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setQuery("")}
                  className="w-11 h-11 items-center justify-center"
                >
                  <X size={18} color={colors.ink} />
                </Pressable>
              )}
            </View>
            {(filters || liked || alpha) && (
              <View className="flex-row gap-2 flex-wrap">
                {(filters || liked) &&
                  chip("Favorites", liked, () => setLiked(!liked))}
                {(filters || alpha) &&
                  chip("Sort A–Z", alpha, () => setAlpha(!alpha))}
              </View>
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {categories.map((name) =>
                chip(
                  name === "All" ? "All (" + items.length + ")" : name,
                  group === name,
                  () => setGroup(name),
                ),
              )}
            </ScrollView>
            {error && (
              <Button
                label="Couldn’t refresh closet. Retry"
                variant="outline"
                onPress={refresh}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.olive} />
          ) : error ? undefined : (
            <View className="gap-4 py-5">
              <Typography>
                {items.length
                  ? "No pieces match your filters."
                  : "Your closet is empty. Add a photo to start your collection."}
              </Typography>
              <Button
                label={items.length ? "Clear filters" : "Choose an outfit"}
                onPress={
                  items.length
                    ? () => {
                        setQuery("");
                        setGroup("All");
                        setLiked(false);
                        setAlpha(false);
                      }
                    : addItem
                }
              />
            </View>
          )
        }
        renderItem={({ item }) => (
          <Card item={item} open={() => setPreview(item.id)} />
        )}
        ListFooterComponent={
          !needle && !liked && group === "All" ? <SavedStyles /> : undefined
        }
      />
      <TryOnStrip />
      {deleting && (
        <DeletePieces
          close={() => setDeleting(false)}
          done={() => setDeleting(false)}
        />
      )}
      {current && (
        <Detail
          item={current}
          close={() => setPreview(undefined)}
          refresh={refresh}
        />
      )}
    </Frame>
  );
}
