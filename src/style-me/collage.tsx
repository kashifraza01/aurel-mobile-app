import { useColors } from "@/appearance";
import { Text, View, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Camera, X } from "lucide-react-native";

import type { Product } from "@/closet-api";
import { Piece } from "@/wardrobe/piece";
import { photo, isAccessory, lookProducts } from "@/wardrobe/products";
import { useSelection } from "@/wardrobe/selection";
import { useTryStyles } from "@/try-on/views";
import { ZoomTarget } from "@/image-zoom";
import { filterLooks, type Curated } from "./looks";

// Reserve a tall column for dresses, trousers and skirts.
const layouts: Record<number, number[][]> = {
  2: [
    [47, 10, 51, 85],
    [2, 4, 48, 82],
  ],
  3: [
    [49, 6, 49, 90],
    [2, 4, 48, 57],
    [6, 62, 40, 34],
  ],
  4: [
    [50, 5, 48, 90],
    [2, 3, 49, 48],
    [6, 52, 39, 24],
    [4, 77, 44, 21],
  ],
  5: [
    [51, 6, 47, 65],
    [2, 3, 48, 47],
    [5, 52, 40, 25],
    [4, 78, 43, 20],
    [51, 73, 45, 25],
  ],
};
export function Collage({ pieces }: { pieces: Product[] }) {
  const rank = (p: Product) =>
    isAccessory(p)
      ? 2
      : /dress|trouser|pant|skirt|jean|jumpsuit|bottom/i.test(
            p.category + " " + p.name,
          )
        ? 0
        : 1;
  const sorted = [...pieces].sort((a, b) => rank(a) - rank(b));
  return (
    <View style={{ flex: 1 }} pointerEvents="none">
      {sorted.map((item, i) => {
        const [x, y, w, h] = layouts[sorted.length]?.[i] ?? [5, 5, 90, 90];
        const uri = photo(item, "front");
        return (
          <View
            key={item.id}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: `${w}%`,
              height: `${h}%`,
            }}
          >
            <Piece key={uri} uri={uri} shadow />
          </View>
        );
      })}
    </View>
  );
}

export function Review({
  curated,
  uri,
  change,
  locked,
  height,
}: {
  curated: Curated;
  uri?: string;
  change: () => void;
  locked: boolean;
  height: number;
}) {
  const s = useTryStyles();
  const c = useColors();
  const { items, setCurated } = useSelection();
  return (
    <View style={[s.row, { alignItems: "stretch", minHeight: height }]}>
      <View style={[s.panel, { flex: 1.08 }]}>
        {uri && (
          <>
            <Image
              source={uri}
              contentFit="contain"
              style={StyleSheet.absoluteFill}
              cachePolicy="memory"
            />
            <ZoomTarget uri={uri} label="Try-on photo" />
          </>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={locked}
          onPress={change}
          style={[
            s.pill,
            {
              paddingHorizontal: 8,
              gap: 4,
              position: "absolute",
              bottom: 12,
              maxWidth: "96%",
            },
          ]}
        >
          <Camera size={17} color={c.ink} />
          <Text style={[s.copy, { fontSize: 13, flexShrink: 1 }]}>
            {uri ? "Change photo" : "Add photo"}
          </Text>
        </Pressable>
      </View>
      <View style={{ flex: 1, gap: 10 }}>
        <Text
          style={[
            s.title,
            { fontSize: 21, lineHeight: 26, letterSpacing: -0.4 },
          ]}
        >
          Selected looks ({curated.looks.length})
        </Text>
        {curated.looks.map((group, i) => (
          <View
            key={group.join(",")}
            style={{
              borderRadius: 12,
              borderWidth: 1,
              borderColor: c.line,
              padding: 8,
              backgroundColor: c.surface,
              height: (height - 50) / 2,
              minHeight: 150,
            }}
          >
            <View style={[s.row, { justifyContent: "space-between" }]}>
              <Text
                style={{ fontFamily: "AurelSerif", fontSize: 19, color: c.ink }}
              >
                Look {i + 1}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove look " + (i + 1)}
                hitSlop={10}
                onPress={() =>
                  setCurated(filterLooks(curated, (_, j) => i !== j))
                }
              >
                <X color={c.ink} size={18} />
              </Pressable>
            </View>
            <Collage pieces={lookProducts(items, group)} />
          </View>
        ))}
      </View>
    </View>
  );
}
