import { Image } from "expo-image";
import { themed, useColors } from "@/appearance";
import { router } from "expo-router";
import {
  ArrowRight,
  ArrowUpRight,
  Ellipsis,
  Plus,
  Search,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import type { Product } from "@/closet-api";
import { Button } from "@/design-system";
import { Frame, useFrame } from "@/onboarding";
import { ZoomTarget } from "@/image-zoom";
import { filterProducts, isAccessory, photo, productName } from "./products";
import { Rack } from "./rack";
import { Shelves } from "./shelves";
import { Piece } from "./piece";
import { ItemAction, TryOnStrip } from "./try-on";
import { useSelection } from "./selection";
import { DeleteButton, DeletePieces } from "./delete-pieces";

type Props = {
  items: Product[];
  onAdd: () => void;
  onManual: () => void;
  refresh: () => void;
  busy: boolean;
  message: string;
  onDismiss: () => void;
};
function Round({
  icon: Icon,
  label,
  onPress,
  solid = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  solid?: boolean;
}) {
  const styles = useLocalStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="active:opacity-75"
      style={[styles.circle, solid && styles.solid]}
    >
      <Icon
        size={21}
        color={solid ? colors.cream : colors.ink}
        strokeWidth={1.7}
      />
    </Pressable>
  );
}

export function Detail({
  item,
  close,
  refresh,
}: {
  item: Product;
  close: () => void;
  refresh: () => void;
}) {
  const styles = useLocalStyles();
  const { top, bottom } = useFrame();
  const reduced = useReducedMotion();
  const [side, setSide] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const uri = photo(item, side ? "side" : "front");
  if (deleting)
    return (
      <DeletePieces item={item} close={() => setDeleting(false)} done={close} />
    );
  return (
    <Modal
      animationType={reduced ? "none" : "fade"}
      onRequestClose={close}
      transparent
    >
      <View style={styles.modal}>
        <ScrollView
          style={styles.detail}
          contentContainerStyle={{
            flexGrow: 1,
            gap: 10,
            paddingTop: top + 8,
            paddingBottom: bottom,
            paddingHorizontal: 18,
          }}
        >
          <View style={styles.between}>
            <Text style={[styles.itemName, { flex: 1 }]}>
              {productName(item)}
            </Text>
            <DeleteButton onPress={() => setDeleting(true)} />
            <ItemAction item={item} favorite />
            <Round icon={X} label="Close preview" onPress={close} />
          </View>
          <Text style={styles.small}>
            {item.category} · {item.color}
          </Text>
          <View style={styles.preview}>
            <Piece key={uri} uri={uri} shadow />
            <ZoomTarget uri={uri} label={productName(item)} />
          </View>
          <ItemAction item={item} full />
          {item.views.length > 1 && (
            <Button
              variant="outline"
              label={side ? "Show front view" : "Show side view"}
              onPress={() => setSide(!side)}
            />
          )}
          <Pressable
            accessibilityRole="button"
            style={styles.reload}
            onPress={refresh}
          >
            <Text style={styles.small}>Reload image</Text>
          </Pressable>
          <TryOnStrip onReview={close} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function Collection({
  items,
  accessory,
  refresh,
}: {
  items: Product[];
  accessory: boolean;
  refresh: () => void;
}) {
  const styles = useLocalStyles();
  const colors = useColors();
  const [selected, select] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const item = selected !== null ? items[selected] : undefined;
  return (
    <>
      <View
        style={styles.stage}
        onLayout={({ nativeEvent: { layout } }) =>
          setArea({ width: layout.width, height: layout.height })
        }
      >
        <Image
          source={
            accessory
              ? require("../../assets/wardrobe/shelves.png")
              : require("../../assets/wardrobe/wall.png")
          }
          contentFit="fill"
          style={styles.background}
        />
        {area.width > 0 &&
          area.height > 0 &&
          (accessory ? (
            <Shelves
              {...area}
              items={items}
              onSelect={(index) => {
                select(index);
                setExpanded(true);
              }}
            />
          ) : (
            <Rack
              {...area}
              items={items}
              selected={selected}
              onSelect={select}
            />
          ))}
        {item && !accessory && (
          <View style={styles.caption}>
            <Text
              style={[styles.itemName, { flex: 1 }]}
              numberOfLines={1}
              accessibilityLiveRegion="polite"
            >
              {productName(item)}
            </Text>
            <ItemAction item={item} />
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded(true)}
              style={styles.expand}
            >
              <Text style={styles.small}>Expand</Text>
              <ArrowUpRight size={17} color={colors.ink} />
            </Pressable>
          </View>
        )}
      </View>
      {item && expanded && (
        <Detail
          item={item}
          refresh={refresh}
          close={() => setExpanded(false)}
        />
      )}
    </>
  );
}

export function Wardrobe({
  items,
  onAdd,
  onManual,
  busy,
  message,
  onDismiss,
  refresh,
}: Props) {
  const styles = useLocalStyles();
  const colors = useColors();
  const { top, width, available } = useFrame();
  const { outfit } = useSelection();
  const [accessory, setAccessory] = useState(() => items.every(isAccessory));
  const [alpha, setAlpha] = useState(false);
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [query, setQuery] = useState("");
  const matches = filterProducts(items, accessory, query, alpha);
  const compact = available < 720;
  const identity = JSON.stringify([accessory, alpha, matches.map((p) => p.id)]);
  return (
    <Frame>
      <ScrollView
        bounces={false}
        contentContainerStyle={{ flexGrow: 1, paddingTop: top + 2 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { gap: compact ? 8 : 13 }]}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>AUREL</Text>
            <View style={styles.add}>
              {busy ? (
                <ActivityIndicator color={colors.olive} />
              ) : (
                <Round
                  label="Add outfit from photos"
                  icon={Plus}
                  solid
                  onPress={onAdd}
                />
              )}
            </View>
          </View>
          <View style={styles.between}>
            <View style={{ flex: 1 }}>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.title,
                  { fontSize: Math.min(width * 0.095, 42) },
                ]}
              >
                My wardrobe
              </Text>
              <Text style={styles.count}>
                {items.length} {items.length === 1 ? "PIECE" : "PIECES"}
              </Text>
            </View>
            <Round
              label={searching ? "Close search" : "Search wardrobe"}
              icon={searching ? X : Search}
              onPress={() => {
                setSearching(!searching);
                setQuery("");
                setMenu(false);
              }}
            />
            <DeleteButton onPress={() => setDeleting(true)} />
            <Round
              label="Wardrobe options"
              icon={Ellipsis}
              onPress={() => setMenu(!menu)}
            />
          </View>
          {menu && (
            <View style={styles.options}>
              {[
                {
                  label: alpha ? "Newest first" : "Sort by name",
                  action: () => setAlpha(!alpha),
                },
                { label: "Add manually", action: onManual },
                { label: "Refresh", action: refresh },
              ].map(({ label, action }) => (
                <Pressable
                  accessibilityRole="button"
                  key={label}
                  onPress={() => {
                    setMenu(false);
                    action();
                  }}
                  style={styles.reload}
                >
                  <Text style={styles.small}>{label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {searching && (
            <TextInput
              autoFocus
              placeholder="Search by name, category or color"
              accessibilityLabel="Search by name, category or color"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              style={styles.search}
              returnKeyType="search"
            />
          )}
          <View style={styles.filters} accessibilityRole="tablist">
            {["Clothing", "Accessories"].map((label, i) => {
              const active = accessory === (i === 1);
              return (
                <Pressable
                  key={label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setAccessory(i === 1);
                    setQuery("");
                    setMenu(false);
                  }}
                  style={[styles.filter, active && styles.solid]}
                >
                  <Text style={[styles.label, active && styles.light]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!!message && (
            <Pressable
              accessibilityRole="button"
              onPress={onDismiss}
              style={styles.between}
            >
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.small, { flex: 1 }]}
              >
                {message}
              </Text>
              <X size={17} color={colors.ink} />
            </Pressable>
          )}
        </View>
        {matches.length ? (
          <Collection
            key={identity}
            items={matches}
            accessory={accessory}
            refresh={refresh}
          />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.itemName}>
              {query
                ? "No matches"
                : accessory
                  ? "No accessories yet"
                  : "No clothing yet"}
            </Text>
            <Button
              label={query ? "Clear search" : "Choose a photo"}
              variant="outline"
              onPress={query ? () => setQuery("") : onAdd}
            />
          </View>
        )}
        {!outfit.length && (
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Style me"
              className="active:opacity-75"
              style={styles.cta}
              onPress={() => router.navigate("/try-on")}
            >
              <Text style={[styles.label, styles.light]}>Style me</Text>
              <ArrowRight size={21} color={colors.cream} />
            </Pressable>
          </View>
        )}
      </ScrollView>
      <TryOnStrip />
      {deleting && (
        <DeletePieces
          close={() => setDeleting(false)}
          done={() => setDeleting(false)}
        />
      )}
    </Frame>
  );
}

const useLocalStyles = themed((colors) => StyleSheet.create({
  header: { paddingHorizontal: 19, paddingBottom: 16 },
  brandRow: { alignItems: "center", justifyContent: "center", minHeight: 46 },
  brand: {
    letterSpacing: 11,
    paddingLeft: 11,
    fontSize: 24,
    fontFamily: "AurelSerif",
    color: colors.ink,
  },
  add: { position: "absolute", right: 0 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  circle: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 22,
    borderColor: "#ddd0bc",
    justifyContent: "center",
    alignItems: "center",
  },
  solid: { backgroundColor: colors.olive, borderColor: colors.olive },
  title: { fontFamily: "AurelSerif", letterSpacing: -1.3, color: colors.ink },
  count: {
    fontFamily: "AurelSans",
    fontSize: 12,
    letterSpacing: 1.55,
    color: colors.ink,
    marginTop: 1,
  },
  filters: {
    flexDirection: "row",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ddcfbd",
    backgroundColor: colors.surface,
  },
  filter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    minHeight: 44,
  },
  label: { fontFamily: "AurelSans", color: colors.ink, fontSize: 16 },
  light: { color: colors.cream },
  options: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    backgroundColor: colors.surface,
    borderRadius: 14,
  },
  search: {
    paddingHorizontal: 13,
    minHeight: 46,
    borderRadius: 13,
    backgroundColor: colors.surface,
    fontSize: 16,
    fontFamily: "AurelSans",
    color: colors.ink,
  },
  stage: {
    flex: 1,
    minHeight: 302,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  background: { position: "absolute", width: "100%", height: "100%" },
  caption: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.cream,
    paddingHorizontal: 20,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
  },
  itemName: {
    fontFamily: "AurelSerif",
    fontSize: 27,
    color: colors.ink,
    letterSpacing: -0.55,
  },
  small: { fontFamily: "AurelSans", fontSize: 14, color: colors.ink },
  expand: {
    borderRadius: 24,
    paddingHorizontal: 14,
    minHeight: 44,
    gap: 5,
    borderColor: "#dfd0bd",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  footer: { paddingHorizontal: 30, paddingVertical: 12 },
  cta: {
    backgroundColor: colors.olive,
    borderRadius: 28,
    minHeight: 49,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    flex: 1,
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  modal: { backgroundColor: "#231a1390", flex: 1, alignItems: "center" },
  detail: {
    backgroundColor: colors.cream,
    width: "100%",
    maxWidth: 480,
    flex: 1,
  },
  preview: { flexGrow: 1, minHeight: 220, marginVertical: 14 },
  reload: { minHeight: 44, justifyContent: "center", alignItems: "center" },
}));
