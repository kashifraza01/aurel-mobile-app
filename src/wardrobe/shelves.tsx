import { themed, useColors } from "@/appearance";
import { useRef, type ComponentRef } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useReducedMotion } from "react-native-reanimated";
import type { Product } from "@/closet-api";

import { Piece } from "./piece";
import { photo, productName } from "./products";

const levels = [0.302, 0.589, 0.871];
type Props = {
  items: Product[];
  width: number;
  height: number;
  onSelect: (index: number) => void;
};
export function Shelves({ items, width, height, onSelect }: Props) {
  const styles = useLocalStyles();
  const colors = useColors();
  const pages = Array.from(
    { length: Math.ceil(items.length / 9) },
    (_, i) => i,
  );
  const list = useRef<ComponentRef<typeof FlatList<number>>>(null);
  const reduced = useReducedMotion();
  function shelf(page: number) {
    return (
      <View style={{ width, height }}>
        {items.slice(page * 9, page * 9 + 9).map((product, i) => {
          const uri = photo(product, "front");
          const row = Math.floor(i / 3);
          return (
            <Pressable
              key={product.id}
              accessibilityLabel={productName(product)}
              accessibilityRole="button"
              onPress={() => onSelect(page * 9 + i)}
              className="active:opacity-75"
              style={{
                position: "absolute",
                top: height * (levels[row] - 0.234),
                left: width * (0.04 + (i % 3) * 0.311),
                width: width * 0.297,
                height: height * 0.24,
              }}
            >
              <View style={styles.shadow} />
              <Piece key={uri} uri={uri} align="bottom" />
            </Pressable>
          );
        })}
        {pages.length > 1 && (
          <View style={styles.bar}>
            {[-1, 1].map((dir) => {
              const Arrow = dir < 0 ? ChevronLeft : ChevronRight;
              const disabled = page + dir < 0 || page + dir >= pages.length;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    dir < 0 ? "Previous shelves" : "Next shelves"
                  }
                  disabled={disabled}
                  key={dir}
                  onPress={() =>
                    list.current?.scrollToIndex({
                      index: page + dir,
                      animated: !reduced,
                    })
                  }
                  style={[styles.arrow, { opacity: disabled ? 0.3 : 1 }]}
                >
                  <Arrow size={20} color={colors.ink} />
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    );
  }
  // Avoid a nested virtualized list and its measurement pass for one shelf.
  if (pages.length === 1) return shelf(0);
  return (
    <FlatList
      ref={list}
      data={pages}
      style={{ width, height, flexGrow: 0 }}
      removeClippedSubviews={false}
      horizontal
      pagingEnabled
      initialNumToRender={1}
      maxToRenderPerBatch={2}
      windowSize={3}
      showsHorizontalScrollIndicator={false}
      keyExtractor={(page) => String(page)}
      getItemLayout={(_, index) => ({
        length: width,
        offset: index * width,
        index,
      })}
      renderItem={({ item }) => shelf(item)}
    />
  );
}
const useLocalStyles = themed((colors) => StyleSheet.create({
  shadow: {
    position: "absolute",
    bottom: 2,
    left: "9%",
    width: "82%",
    height: 3,
    borderRadius: 30,
    backgroundColor: "#58302038",
    boxShadow: "0 1px 5px #361b0780",
  },
  bar: {
    position: "absolute",
    left: "5%",
    right: "5%",
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
}));
