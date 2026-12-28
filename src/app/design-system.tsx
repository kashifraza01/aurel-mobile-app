import { useColors } from "@/appearance";
import { useState, useSyncExternalStore } from "react";
import {
  Modal,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Artwork, Button, ColorSwatch, FabricSwatch, FloatingTabBar, Icon, ListRow, ProductGrid, SearchField, SectionHeading, SelectionTabs, Typography, palette, type Garment, type IconName } from "@/design-system";

const categories = ["All", "Tops", "Outerwear"] as const;
const navigation = [
  { label: "Today", icon: "calendar" },
  { label: "Closet", icon: "hanger" },
  { label: "Scan", icon: "scan" },
  { label: "Style", icon: "sparkle" },
  { label: "You", icon: "user" },
] as const;
const icons: IconName[][] = [
  ["home", "hanger", "scan", "sparkle", "bookmark", "user"],
  ["heart", "search", "filters", "plus", "share", "more"],
];
const fabrics = [
  { label: "Ivory knit", region: [485, 388, 81, 81] },
  { label: "Camel wool", region: [587, 388, 81, 81] },
  { label: "Burgundy leather", region: [689, 388, 81, 81] },
  { label: "Olive knit", region: [818, 397, 30, 20] },
] as const;
const products = [
  {
    id: "coat",
    name: "Trench coat",
    category: "Outerwear",
    photo: { region: [924, 327, 187, 271], maskHeart: true },
  },
  {
    id: "shirt",
    name: "Ivory shirt",
    category: "Tops",
    photo: { region: [1126, 327, 183, 271], maskHeart: true },
  },
  {
    id: "shoes",
    name: "Black loafers",
    category: "Shoes",
    photo: { region: [1325, 327, 185, 271], maskHeart: true },
  },
  {
    id: "knit",
    name: "Sage knit",
    category: "Tops",
    photo: { region: [924, 660, 187, 261], maskHeart: true },
  },
  {
    id: "jacket",
    name: "Brown suede jacket",
    category: "Outerwear",
    photo: { region: [1126, 660, 183, 261], maskHeart: true },
  },
  {
    id: "bag",
    name: "Burgundy shoulder bag",
    category: "Bags",
    photo: { region: [1325, 660, 185, 261], maskHeart: true },
  },
] as const;
const garments: Garment[] = [
  {
    id: "jacket",
    name: "Suede jacket",
    caption: "86 pieces",
    photo: { region: [485, 647, 187, 165], maskHeart: true },
  },
  {
    id: "pants",
    name: "Pleated trousers",
    caption: "86 pieces",
    photo: { region: [691, 647, 187, 165], maskHeart: true },
  },
];
const rows: Garment[] = [
  { id: "knit", name: "Sage knit", photo: { region: [500, 912, 46, 33] } },
  { id: "bag", name: "Leather bag", photo: { region: [500, 963, 46, 32] } },
];
const samples = [
  ["Serif / 28pt", "My wardrobe", "title", 50],
  ["Serif / 20pt", "Sunday brunch", "subtitle", 36],
  ["Sans / 15pt", "Pick your favorite pieces.", "body", 21],
  ["Sans / 13pt", "86 pieces", "small", 18],
] as const;
const names = Object.keys(palette) as (keyof typeof palette)[];

const subscribe = () => () => {};

export default function Index() {
  const colors = useColors();
  const viewport = useWindowDimensions();
  // Keep the first client render consistent with Expo Router's server layout.
  const width = useSyncExternalStore(
    subscribe,
    () => viewport.width,
    () => 390,
  );
  const wide = width >= 1150;
  const large = width >= 1440;
  const [tab, setTab] =
    useState<(typeof navigation)[number]["label"]>("Closet");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [fabric, setFabric] = useState<string>("Olive knit");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [detail, setDetail] = useState<Garment>();
  const [dialog, setDialog] = useState<"Create my closet" | "Choose photos">();
  const [chosen, setChosen] = useState<string[]>([]);
  const actions = {
    favorites,
    onFavorite: ({ id }: Garment) =>
      setFavorites((prev) =>
        prev.includes(id) ? prev.filter((key) => key !== id) : [...prev, id],
      ),
    onOpen: (item: Garment) =>
      setDetail(products.find((p) => p.id === item.id) ?? item),
  };
  const visible = products.filter(
    (item) =>
      (category === "All" || category === item.category) &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const close = () => {
    setDialog(undefined);
    setDetail(undefined);
  };
  const perRow = width >= 780 ? 6 : width >= 365 ? 3 : 2;
  const columns = width < 540 ? 2 : 3;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="self-center w-full max-w-[1536px] px-4 sm:px-8 pb-6">
          <View className="flex-row items-center border-b border-taupe gap-3 sm:gap-8 min-h-[72px]">
            <Text className="font-display text-ink tracking-[2px] text-[32px] sm:text-[54px]">
              AUREL
            </Text>
            <View className="bg-ink h-6 sm:h-10 w-px" />
            <Text className="font-body text-ink text-[18px] sm:text-[29px] flex-1">
              Design system
            </Text>
            {width >= 540 && (
              <Text className="font-body text-ink text-[19px]">iOS / 01</Text>
            )}
          </View>
          <View className="gap-2 py-5 sm:py-6 border-b border-taupe">
            {Array.from({ length: names.length / perRow }, (_, i) => (
              <View className="flex-row gap-2 sm:gap-4" key={i}>
                {names.slice(i * perRow, (i + 1) * perRow).map((name) => (
                  <ColorSwatch key={name} name={name} />
                ))}
              </View>
            ))}
          </View>
          <View className={wide ? "flex-row pt-4" : "pt-5 gap-7"}>
            <View className={wide ? "flex-1 pr-5 gap-6" : "gap-6"}>
              <View className="gap-3">
                <SectionHeading>Typography</SectionHeading>
                {samples.map(([label, copy, variant, size]) => (
                  <View className="flex-row items-center" key={label}>
                    <Text className="w-[32%] font-body text-ink text-[13px] xl:text-[15px]">
                      {label}
                    </Text>
                    <Typography
                      variant={variant}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[
                        { flex: 1 },
                        large && {
                          fontSize: size,
                          lineHeight: Math.round(size * 1.12),
                        },
                      ]}
                    >
                      {copy}
                    </Typography>
                  </View>
                ))}
              </View>
              <View className="gap-3">
                <SectionHeading>Buttons</SectionHeading>
                <Button
                  label="Create my closet"
                  icon="arrow"
                  onPress={() => setDialog("Create my closet")}
                />
                <Button
                  label="Choose photos"
                  variant="outline"
                  onPress={() => setDialog("Choose photos")}
                />
                <Button label="Continue" disabled onPress={() => {}} />
              </View>
              <View className="gap-5">
                <SectionHeading>Icons</SectionHeading>
                {icons.map((row) => (
                  <View key={row[0]} className="flex-row justify-between px-3">
                    {row.map((name) => (
                      <Icon key={name} name={name} size={wide ? 33 : 28} />
                    ))}
                  </View>
                ))}
              </View>
              <View className="gap-4">
                <SectionHeading>Tab bar (floating)</SectionHeading>
                <FloatingTabBar
                  tabs={navigation}
                  value={tab}
                  onChange={setTab}
                />
              </View>
            </View>
            <View
              className={
                wide ? "flex-1 border-x border-taupe px-5 gap-4" : "gap-5"
              }
            >
              <View className="gap-2">
                <SectionHeading>Selection tabs</SectionHeading>
                <SelectionTabs
                  options={categories}
                  value={category}
                  onChange={setCategory}
                />
              </View>
              <View className="gap-2">
                <SectionHeading>Fabric swatches</SectionHeading>
                <View accessibilityRole="radiogroup" className="flex-row gap-2">
                  {fabrics.map(({ label, region }) => (
                    <FabricSwatch
                      key={label}
                      label={label}
                      photo={{ region }}
                      selected={fabric === label}
                      onPress={() => setFabric(label)}
                    />
                  ))}
                </View>
              </View>
              <View className="gap-2">
                <SectionHeading>Search</SectionHeading>
                <SearchField value={query} onChangeText={setQuery} />
              </View>
              <View className="gap-2">
                <SectionHeading>Garment cards</SectionHeading>
                <ProductGrid
                  compact
                  columns={2}
                  items={garments}
                  {...actions}
                />
              </View>
              <View className="gap-1">
                <SectionHeading>List rows</SectionHeading>
                {rows.map((item) => (
                  <ListRow key={item.id} item={item} {...actions} />
                ))}
              </View>
            </View>
            <View className={wide ? "flex-[1.46] pl-5 gap-9" : "gap-4"}>
              <SectionHeading>
                Product grid ({Math.ceil(visible.length / columns)} × {columns})
              </SectionHeading>
              <ProductGrid columns={columns} items={visible} {...actions} />
            </View>
          </View>
        </View>
      </ScrollView>
      {(dialog || detail) && (
        <Modal transparent animationType="fade" onRequestClose={close}>
          <View
            className="flex-1 justify-center items-center p-5"
            style={[{ backgroundColor: colors.ink + "80" }]}
          >
            <View
              className="w-full max-w-[380px] max-h-[90%] rounded-3xl overflow-hidden"
              style={{ backgroundColor: colors.cream }}
            >
              <ScrollView>
                <View className="p-5 gap-4">
                  <Typography variant="title">
                    {detail?.name ?? dialog}
                  </Typography>
                  {detail ? (
                    <>
                      <View className="w-full aspect-[0.7] rounded-xl overflow-hidden">
                        <Artwork photo={detail.photo} />
                      </View>
                      <Button
                        label={
                          favorites.includes(detail.id)
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                        onPress={() => actions.onFavorite(detail)}
                      />
                    </>
                  ) : (
                    <>
                      <Typography>
                        Choose pieces for your sample closet.
                      </Typography>
                      <ProductGrid
                        items={products}
                        favorites={chosen}
                        onFavorite={toggleChosen}
                        onOpen={toggleChosen}
                      />
                      <Button
                        label={"Continue (" + chosen.length + ")"}
                        disabled={!chosen.length}
                        onPress={close}
                      />
                    </>
                  )}
                  <Button variant="outline" label="Close" onPress={close} />
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );

  function toggleChosen({ id }: Garment) {
    setChosen((prev) =>
      prev.includes(id) ? prev.filter((key) => key !== id) : [...prev, id],
    );
  }
}
