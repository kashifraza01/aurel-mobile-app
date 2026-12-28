import { themed, useColors } from "@/appearance";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Share,
  type LucideIcon,
  X,
} from "lucide-react-native";

import { ZoomTarget } from "@/image-zoom";
import type { useCloset } from "@/use-closet";
import { Piece } from "@/wardrobe/piece";
import { lookProducts, photo, productName } from "@/wardrobe/products";
import type { Session } from "./use-try-on";

export const useTryStyles = themed((c) => StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: {
    fontFamily: "AurelSerif",
    fontSize: 35,
    letterSpacing: -1,
    color: c.ink,
    lineHeight: 40,
  },
  copy: { fontFamily: "AurelSans", fontSize: 15, color: c.ink, lineHeight: 21 },
  label: {
    fontFamily: "AurelBold",
    fontSize: 12,
    letterSpacing: 1,
    color: c.ink,
  },
  panel: {
    backgroundColor: c.surface,
    borderRadius: 14,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    backgroundColor: c.surface,
    borderRadius: 30,
    paddingHorizontal: 14,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  round: {
    width: 37,
    height: 37,
    borderRadius: 20,
    backgroundColor: c.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  thumb: {
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    backgroundColor: c.surface,
  },
  line: { borderTopWidth: 1, borderColor: c.line, paddingTop: 13 },
  check: {
    backgroundColor: c.olive,
    width: 20,
    height: 20,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
}));
export function Button({
  label,
  icon: Icon,
  press,
  outline,
  disabled,
  style,
}: {
  label: string;
  icon?: LucideIcon;
  press: () => void;
  outline?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const s = useTryStyles();
  const c = useColors();
  const color = disabled ? c.muted : outline ? c.ink : c.cream;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={press}
      className="active:opacity-80"
      style={[
        s.row,
        {
          alignSelf: "stretch",
          paddingVertical: 9,
          justifyContent: "center",
          minHeight: 46,
          borderRadius: 11,
          borderWidth: outline ? 1 : 0,
          borderColor: "#AD9F88",
          backgroundColor: disabled ? c.surface : outline ? c.cream : c.olive,
          paddingHorizontal: 6,
        },
        style,
      ]}
    >
      {Icon && (
        <Icon
          color={color}
          size={20}
          strokeWidth={1.7}
          fill={Icon === Bookmark && label === "Saved" ? color : "none"}
        />
      )}
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        numberOfLines={2}
        style={[
          s.copy,
          {
            color,
            fontSize: Icon ? 14 : 16,
            flexShrink: 1,
            textAlign: "center",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Empty({ height }: { height: number }) {
  const s = useTryStyles();
  return (
    <View style={[s.panel, { height, gap: 12 }]}>
      <Svg width="52%" height="64%" viewBox="0 0 155 167">
        <Path
          stroke="#9C8D78"
          strokeWidth={2.1}
          fill="none"
          strokeLinecap="round"
          d="M4 163 Q6 122 24 118 Q18 101 28 91 C44 75 24 60 41 36 C50 22 50 1 75 7 C101 3 103 23 108 41 C111 53 125 63 118 82 Q113 94 119 104 M29 115 Q62 106 59 93 Q62 82 57 76 M103 75 Q94 99 110 105 L132 113 Q150 120 151 163"
        />
      </Svg>
      <Text style={s.copy}>Add a photo to get started</Text>
    </View>
  );
}
function Scan({ height }: { height: number }) {
  const y = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    y.value = reduced ? 0.5 : 0;
    if (!reduced)
      y.value = withRepeat(withTiming(1, { duration: 2300 }), -1, true);
    return () => cancelAnimation(y);
  }, [reduced, y]);
  const animation = useAnimatedStyle(() => ({
    transform: [{ translateY: (height - 38) * y.value }],
  }));
  return (
    <Animated.View
      style={[{ position: "absolute", left: 0, right: 0, top: 0 }, animation]}
    >
      <LinearGradient
        colors={["#FDE99500", "#FFE28D99", "#FFFBD9", "#FFE28D99", "#FDE99500"]}
        locations={[0, 0.46, 0.5, 0.54, 1]}
        style={{ height: 38 }}
      />
    </Animated.View>
  );
}
export function Portrait({
  uri,
  height,
  scan = false,
}: {
  uri: string;
  height: number;
  scan?: boolean;
}) {
  const s = useTryStyles();
  const c = useColors();
  return (
    <View style={[s.panel, { height }]}>
      <Image
        source={uri}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        cachePolicy="memory"
      />
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            width: 27,
            height: 27,
            borderColor: scan ? c.olive : c.white,
            borderRadius: 3,
            ...(i % 2
              ? { right: "14%" as const, borderRightWidth: 3 }
              : { left: "14%" as const, borderLeftWidth: 3 }),
            ...(i < 2
              ? { top: "7%" as const, borderTopWidth: 3 }
              : { bottom: "7%" as const, borderBottomWidth: 3 }),
          }}
        />
      ))}
      {scan ? (
        <Scan height={height} />
      ) : (
        <ZoomTarget uri={uri} label="Photo preview" />
      )}
    </View>
  );
}
export function Progress({
  session,
  uri,
  height,
  background,
}: {
  session: Session;
  uri: string;
  height: number;
  background: () => void;
}) {
  const s = useTryStyles();
  const c = useColors();
  const count = session.count,
    done = session.looks.length;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ marginHorizontal: 14 }}>
        <Portrait uri={uri} height={height} scan />
      </View>
      <View style={{ gap: 8 }}>
        <Text
          accessibilityLiveRegion="polite"
          style={[s.title, { textAlign: "center" }]}
        >
          Creating look {done + 1} of {count}
        </Text>
        <Text
          style={[
            s.copy,
            { color: c.muted, textAlign: "center", paddingHorizontal: 26 },
          ]}
        >
          Styling your selected pieces and adapting the look to you…
        </Text>
      </View>
      <View style={{ gap: 11, marginHorizontal: 14 }}>
        <View style={s.row}>
          {Array.from({ length: count }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                borderRadius: 20,
                height: 21,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor:
                  i < done ? c.olive : i === done ? "#938C70" : c.surface,
              }}
            >
              {i < done ? (
                <Check color="white" size={16} />
              ) : i === done ? (
                <ActivityIndicator color="white" size="small" />
              ) : null}
            </View>
          ))}
        </View>
        <Text style={[s.copy, { textAlign: "center" }]}>
          {done} of {count} looks ready
        </Text>
      </View>
      <Button outline label="Continue in background" press={background} />
    </View>
  );
}
type Closet = ReturnType<typeof useCloset>;

function LookPieces({ closet, ids }: { closet: Closet; ids: string[] }) {
  const s = useTryStyles();
  const c = useColors();
  const pieces = lookProducts(closet.items, ids);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>IN THIS LOOK</Text>
      {pieces.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10 }}
        >
          {pieces.map((item) => {
            const uri = photo(item, "front");
            const name = productName(item);
            return (
              <View key={item.id} style={{ width: 84, gap: 4 }}>
                <View style={[s.panel, { height: 88 }]}>
                  <Piece key={uri} uri={uri} />
                  <ZoomTarget uri={uri} label={name} />
                </View>
                <Text
                  numberOfLines={2}
                  style={[s.copy, { fontSize: 13, lineHeight: 16 }]}
                >
                  {name}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      )}
      {closet.error ? (
        <Button outline label="Retry loading pieces" press={closet.refresh} />
      ) : (
        !pieces.length &&
        (closet.loading ? (
          <ActivityIndicator color={c.olive} />
        ) : (
          <Text style={s.copy}>These pieces are no longer in your closet.</Text>
        ))
      )}
    </View>
  );
}

export function Carousel({
  closet,
  session,
  index,
  setIndex,
  height,
  favorite,
  share,
}: {
  closet: Closet;
  session: Session;
  index: number;
  setIndex: (i: number) => void;
  height: number;
  favorite: () => void;
  share: () => void;
}) {
  const s = useTryStyles();
  const c = useColors();
  const [width, setWidth] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const looks = session.looks;
  useEffect(() => {
    scroll.current?.scrollTo({ x: index * width, animated: false });
  }, [width, index]);
  function select(i: number) {
    setIndex((i + looks.length) % looks.length);
  }
  const saved = looks[index]?.favorite;
  const ids = looks[index]?.itemIds;
  const rail = !!session.title && looks.length > 1;
  const thumbnails = looks.map((l, i) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Show look " + (i + 1)}
      accessibilityState={{ selected: index === i }}
      key={i}
      style={[
        s.thumb,
        {
          flex: 1,
          height: rail ? undefined : Math.min(155, width * 0.41),
          borderColor: index === i ? c.olive : "transparent",
        },
      ]}
      onPress={() => select(i)}
    >
      <Image
        source={l.url}
        contentFit="contain"
        cachePolicy="memory"
        style={StyleSheet.absoluteFill}
      />
    </Pressable>
  ));
  return (
    <View style={{ gap: 16 }}>
      {session.title && (
        <View style={{ alignItems: "center" }}>
          <Text
            style={[
              s.title,
              { fontFamily: "AurelItalic", textAlign: "center" },
            ]}
          >
            {session.title}
          </Text>
          <Text style={s.copy}>
            AI try-on results ({index + 1} of {looks.length})
          </Text>
        </View>
      )}
      <View
        style={rail ? [s.row, { alignItems: "stretch", height }] : undefined}
      >
        <View
          style={[s.panel, { height }, rail && { flex: 1 }]}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          {!!width && (
            <ScrollView
              ref={scroll}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={StyleSheet.absoluteFill}
              onMomentumScrollEnd={(e) =>
                select(Math.round(e.nativeEvent.contentOffset.x / width))
              }
            >
              {looks.map((look, i) => (
                <View key={i} style={{ width, height }}>
                  <Image
                    source={look.url}
                    cachePolicy="memory"
                    style={StyleSheet.absoluteFill}
                    contentFit="contain"
                  />
                  <ZoomTarget
                    uri={look.url}
                    label={"Look " + (i + 1) + " of " + looks.length}
                  />
                </View>
              ))}
            </ScrollView>
          )}
          {!rail &&
            looks.length > 1 &&
            ([ChevronLeft, ChevronRight] as const).map((Icon, i) => (
              <Pressable
                key={i}
                accessibilityLabel={i ? "Next look" : "Previous look"}
                accessibilityRole="button"
                hitSlop={6}
                style={[
                  s.round,
                  {
                    position: "absolute",
                    ...(i ? { right: 10 } : { left: 10 }),
                  },
                ]}
                onPress={() => select(index + (i ? 1 : -1))}
              >
                <Icon color={c.ink} size={22} />
              </Pressable>
            ))}
          {!rail && looks.length > 1 && (
            <View
              style={[s.pill, { position: "absolute", right: 10, bottom: 14 }]}
            >
              <Text style={[s.copy, { fontSize: 13 }]}>
                {index + 1} of {looks.length}
              </Text>
            </View>
          )}
        </View>
        {rail && (
          <View style={{ width: "23%", gap: 8 }}>
            {thumbnails}
            <Text style={[s.copy, { textAlign: "center" }]}>
              {index + 1} / {looks.length}
            </Text>
            <View style={[s.row, { gap: 2, justifyContent: "space-between" }]}>
              {([ChevronLeft, ChevronRight] as const).map((Icon, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={i ? "Next look" : "Previous look"}
                  onPress={() => select(index + (i ? 1 : -1))}
                  style={[
                    s.round,
                    {
                      width: "48%",
                      height: 33,
                      borderWidth: 1,
                      borderColor: c.line,
                    },
                  ]}
                >
                  <Icon color={c.ink} size={19} />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
      {ids && <LookPieces key={index} closet={closet} ids={ids} />}
      {!rail && looks.length > 1 && <View style={s.row}>{thumbnails}</View>}
      {session.state === "failed" && (
        <ResultActions saved={!!saved} favorite={favorite} share={share} />
      )}
    </View>
  );
}
export function ResultActions({
  saved,
  favorite,
  share,
}: {
  saved: boolean;
  favorite: () => void;
  share: () => void;
}) {
  const s = useTryStyles();
  return (
    <View style={s.row}>
      <Button
        style={{ flex: 1.35, minHeight: 50 }}
        label={saved ? "Saved" : "Save look"}
        icon={Bookmark}
        press={favorite}
      />
      <Button
        style={{ flex: 1, minHeight: 50 }}
        outline
        label="Share"
        icon={Share}
        press={share}
      />
    </View>
  );
}
const tips = [
  [
    require("@/assets/wardrobe/tip-0.png"),
    "Full body in frame",
    "Show your entire outfit from head to toe.",
  ],
  [
    require("@/assets/wardrobe/tip-1.png"),
    "Cropped or close-up",
    "We need a full-length photo, not a portrait or waist-up shot.",
  ],
  [
    require("@/assets/wardrobe/tip-2.png"),
    "Well-lit and clear",
    "Use natural, even lighting and a simple background for the best result.",
  ],
] as const;
export function Tips({ choose }: { choose: () => void }) {
  const s = useTryStyles();
  const c = useColors();
  return (
    <View style={{ gap: 14 }}>
      <Text
        style={[s.title, { fontFamily: "AurelItalic", textAlign: "center" }]}
      >
        Get the best preview
      </Text>
      <Text style={[s.label, { textAlign: "center" }]}>
        A FEW QUICK TIPS FOR A MORE REALISTIC TRY-ON
      </Text>
      {tips.map(([source, title, caption], i) => {
        const Icon = i === 1 ? X : Check,
          color = i === 1 ? c.danger : c.olive;
        return (
          <View
            key={i}
            style={[
              s.row,
              {
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 12,
                overflow: "hidden",
              },
            ]}
          >
            <Image
              source={source}
              style={{ width: "43%", height: "100%", minHeight: 144 }}
            />
            <View
              style={{ flex: 1, paddingVertical: 12, paddingRight: 10, gap: 5 }}
            >
              <View style={s.row}>
                <View style={[s.check, { backgroundColor: color }]}>
                  <Icon size={14} color="white" />
                </View>
                <Text style={[s.label, { color }]}>
                  {i === 1 ? "NOT IDEAL" : "GOOD"}
                </Text>
              </View>
              <Text style={[s.copy, { fontFamily: "AurelBold" }]}>{title}</Text>
              <Text style={s.copy}>{caption}</Text>
            </View>
          </View>
        );
      })}
      <Button label="CHOOSE MY PHOTO" press={choose} />
    </View>
  );
}
