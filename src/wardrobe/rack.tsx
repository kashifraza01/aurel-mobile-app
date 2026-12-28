import { themed, useColors } from "@/appearance";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  clamp,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { Product } from "@/closet-api";

import { photo, productName } from "./products";
import { Piece } from "./piece";
import { Rail } from "./rail";

const settle = { duration: 400, dampingRatio: 1 };
type Frame = { width: number; height: number };
type Motion = {
  position: SharedValue<number>;
  sway: SharedValue<number>;
  reduced: boolean;
  pitch: number;
  selected: number | null;
};

function Garment({
  item,
  index,
  width,
  height,
  position,
  sway,
  reduced,
  pitch,
  selected,
  onSelect,
}: Motion & Frame & { item: Product; index: number; onSelect: () => void }) {
  const styles = useLocalStyles();
  const colors = useColors();
  const active = selected === index;
  const sideUri = photo(item, "side");
  const frontUri = photo(item, "front");
  const [front, setFront] = useState<{ uri: string; loaded: boolean }>();
  const result = front && front.uri === frontUri ? front.loaded : undefined;
  const showingFront = active && result;
  // Retain the outgoing cutout until it finishes turning back to the side.
  useEffect(() => {
    if (active || !front) return;
    const timer = setTimeout(
      () => setFront(undefined),
      reduced ? 0 : settle.duration,
    );
    return () => clearTimeout(timer);
  }, [active, front, reduced]);
  const gap =
    selected === null ? 0 : Math.sign(index - selected) * width * 0.223;
  const spread = useSharedValue(gap);
  const hem = useSharedValue(gap);
  const turn = useSharedValue(0);
  useEffect(() => {
    spread.set(reduced ? gap : withSpring(gap, settle));
    // A garment's lower edge trails the hook and swings past it as the rail settles.
    hem.set(
      reduced ? gap : withSpring(gap, { duration: 670, dampingRatio: 0.67 }),
    );
  }, [gap, reduced, spread, hem]);
  useEffect(() => {
    const target = showingFront ? 1 : 0;
    turn.set(reduced ? target : withSpring(target, settle));
  }, [showingFront, reduced, turn]);
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateX: (index - position.get()) * pitch + spread.get() },
      {
        rotateZ:
          (sway.get() + clamp((spread.get() - hem.get()) * 0.09, -5, 5)) *
            (1 - turn.get() * 0.8) *
            (1 + (index % 3) * 0.1) +
          "deg",
      },
    ],
  }));
  const side = useAnimatedStyle(() => ({
    opacity: clamp(1 - turn.get() * 1.65, 0, 1),
    transform: [
      { perspective: 900 },
      { rotateY: turn.get() * 68 + "deg" },
      { scaleX: 1 - turn.get() * 0.35 },
    ],
  }));
  const face = useAnimatedStyle(() => ({
    opacity: clamp((turn.get() - 0.25) * 1.8, 0, 1),
    transform: [
      { perspective: 900 },
      { rotateY: (turn.get() - 1) * 70 + "deg" },
    ],
  }));
  const long = /dress|trouser|jean|pant|skirt|coat|gown|jumpsuit/i.test(
    item.name + " " + item.category,
  );
  const top = height * 0.053;
  const frontHeight = height - top - 55;
  const drop = Math.min(frontHeight, height * (long ? 0.82 : 0.665));
  const sideWidth = Math.min(width * 0.32, drop * 0.51);
  const frontWidth = width * 0.485;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.hanger,
        {
          top: top - 10,
          left: (width - frontWidth) / 2,
          width: frontWidth,
          height: frontHeight,
          zIndex: active ? 1000000 : index + 1,
        },
        body,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.photo,
          {
            width: sideWidth,
            left: (frontWidth - sideWidth) / 2,
            height: drop,
          },
          side,
        ]}
      >
        <Piece key={sideUri} uri={sideUri} align="top" shadow />
      </Animated.View>
      {(active || front) && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.photo,
            { width: frontWidth, height: frontHeight },
            face,
          ]}
        >
          <Piece
            key={frontUri}
            uri={frontUri}
            align="top"
            shadow
            onResult={(loaded) => setFront({ uri: frontUri, loaded })}
          />
        </Animated.View>
      )}
      {active && !result && (
        <View pointerEvents="none" style={styles.indicator}>
          {result === false ? (
            <ImageOff size={19} color={colors.muted} />
          ) : (
            <ActivityIndicator size="small" color={colors.olive} />
          )}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={productName(item)}
        accessibilityState={{ selected: active }}
        accessibilityHint={
          active ? "Return to the rack" : "Show the front view"
        }
        onPress={onSelect}
        style={{
          position: "absolute",
          left: active ? 0 : (frontWidth - pitch) / 2,
          width: active ? frontWidth : pitch,
          height: active ? frontHeight : drop,
        }}
      />
    </Animated.View>
  );
}

export function Rack({
  items,
  width,
  height,
  selected,
  onSelect,
}: Frame & {
  items: Product[];
  selected: number | null;
  onSelect: (index: number | null) => void;
}) {
  const styles = useLocalStyles();
  const colors = useColors();
  const last = items.length - 1;
  const pitch = Math.max(
    44,
    Math.min(width * 0.18, width / (Math.min(items.length, 7) + 1.25)),
  );
  const inset = Math.min(last / 2, Math.floor((width * 0.42) / pitch));
  const [center, setCenter] = useState(inset);
  const position = useSharedValue(inset);
  const origin = useSharedValue(inset);
  const sway = useSharedValue(0);
  const reduced = useReducedMotion();
  // Recycle distant hangers in chunks, leaving gesture updates on the UI thread.
  const [windowCenter, setWindowCenter] = useState(Math.round(inset));
  useAnimatedReaction(
    () => Math.round(position.get() / 4) * 4,
    (next, prev) => {
      if (next !== prev) scheduleOnRN(setWindowCenter, next);
    },
  );
  const browsing = selected === null;
  const min = browsing ? inset : 0;
  const max = browsing ? last - inset : last;
  const count = Math.max(1, Math.ceil((last - 2 * inset) / 5) + 1);
  const page = clamp(
    Math.round(
      ((center - inset) / Math.max(1, last - 2 * inset)) * (count - 1),
    ),
    0,
    count - 1,
  );
  const singlePage = browsing && count === 1;
  function commit(index: number, open: boolean) {
    setCenter(index);
    if (open) onSelect(index);
  }
  function move(index: number, open: boolean) {
    const dest = open
      ? clamp(index, 0, last)
      : clamp(index, inset, last - inset);
    position.set(reduced ? dest : withSpring(dest, settle));
    setCenter(dest);
    onSelect(open ? dest : null);
  }
  function step(dir: number) {
    if (!browsing) move(selected + dir, true);
    else if (count === 1) move(dir > 0 ? 0 : last, true);
    else move(inset + ((page + dir) * (last - 2 * inset)) / (count - 1), false);
  }
  const pan = usePanGesture({
    enabled: last > 0,
    activeOffsetX: [-7, 7],
    failOffsetY: [-14, 14],
    enableTrackpadTwoFingerGesture: true,
    onActivate: () => {
      cancelAnimation(position);
      origin.set(position.get());
    },
    onUpdate: (e) => {
      const stride = browsing ? pitch : width * 0.29;
      const raw = origin.get() - e.translationX / stride;
      const bounded = browsing
        ? singlePage
          ? clamp(raw, 0, last)
          : clamp(raw, min, max)
        : clamp(raw, Math.max(0, selected - 1), Math.min(last, selected + 1));
      position.set(bounded + clamp((raw - bounded) * 0.22, -0.55, 0.55));
      if (!reduced) sway.set(clamp(e.velocityX / 280, -5, 5));
    },
    onDeactivate: (e) => {
      const velocity = e.canceled
        ? 0
        : -e.velocityX / (browsing ? pitch : width * 0.29);
      const projected = position.get() + clamp(velocity * 0.15, -4, 4);
      const open =
        singlePage && !e.canceled && Math.abs(projected - inset) > 0.45;
      let dest = open
        ? clamp(Math.round(projected), 0, last)
        : clamp(Math.round(projected), min, max);
      if (!browsing) dest = clamp(dest, selected - 1, selected + 1);
      if (e.canceled)
        dest = selected ?? clamp(Math.round(origin.get()), min, max);
      if (reduced) position.set(dest);
      else {
        position.set(
          withSpring(dest, {
            duration: 400,
            dampingRatio: 0.8,
            velocity: clamp(velocity, -12, 12),
          }),
        );
        sway.set(
          withSpring(0, {
            duration: 400,
            dampingRatio: 0.8,
            velocity: e.velocityX / 55,
          }),
        );
      }
      scheduleOnRN(commit, dest, open || !browsing);
    },
  });
  const first = Math.max(0, windowCenter - 7);
  return (
    <>
      <Rail top={height * 0.053} />
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View style={StyleSheet.absoluteFill}>
          {items.slice(first, windowCenter + 8).map((item, i) => {
            const index = first + i;
            return (
              <Garment
                key={item.id}
                {...{
                  width,
                  height,
                  index,
                  item,
                  pitch,
                  position,
                  sway,
                  reduced,
                  selected,
                }}
                onSelect={() => move(index, selected !== index)}
              />
            );
          })}
        </Animated.View>
      </GestureDetector>
      {browsing && (
        <LinearGradient
          pointerEvents="none"
          colors={["#F8F5EE00", colors.cream]}
          style={styles.wash}
        />
      )}
      <View
        pointerEvents="box-none"
        style={[styles.controls, { bottom: browsing ? 29 : 72 }]}
      >
        {([-1, 1] as const).map((dir) => {
          const disabled =
            last === 0 ||
            ((count > 1 || !browsing) &&
              (dir < 0 ? center <= min : center >= max));
          const Arrow = dir === -1 ? ChevronLeft : ChevronRight;
          return (
            last > 0 && (
              <Pressable
                key={dir}
                accessibilityRole="button"
                accessibilityLabel={
                  dir < 0 ? "Previous clothes" : "Next clothes"
                }
                onPress={() => step(dir)}
                disabled={disabled}
                style={[styles.arrow, { opacity: disabled ? 0.42 : 1 }]}
              >
                <Arrow size={22} strokeWidth={1.6} color={colors.ink} />
              </Pressable>
            )
          );
        })}
        {browsing && count > 1 && (
          <View pointerEvents="none" style={styles.dots}>
            {Array.from({ length: Math.min(count, 5) }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i ===
                      clamp(
                        page - Math.max(0, Math.min(page - 2, count - 5)),
                        0,
                        4,
                      )
                        ? colors.olive
                        : "#cdbba6",
                  },
                ]}
              />
            ))}
          </View>
        )}
      </View>
      {browsing && (
        <Text pointerEvents="none" style={styles.hint}>
          {last > 0 ? "Swipe to browse   ·   " : ""}Tap a piece to view
        </Text>
      )}
    </>
  );
}
const useLocalStyles = themed((colors) => StyleSheet.create({
  hanger: {
    position: "absolute",
    transformOrigin: "center top",
    overflow: "visible",
  },
  photo: { position: "absolute", top: 0, transformOrigin: "center top" },
  indicator: {
    position: "absolute",
    alignSelf: "center",
    top: "42%",
    padding: 8,
    backgroundColor: colors.cream,
    borderRadius: 24,
  },
  wash: { position: "absolute", bottom: 0, width: "100%", height: "24%" },
  controls: {
    position: "absolute",
    left: "6%",
    right: "6%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  arrow: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.surface,
    boxShadow: "0 2px 7px #38190521",
  },
  dots: {
    position: "absolute",
    left: "25%",
    right: "25%",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  dot: { width: 7, height: 7, borderRadius: 5 },
  hint: {
    position: "absolute",
    bottom: 7,
    width: "100%",
    textAlign: "center",
    fontSize: 13,
    fontFamily: "AurelSans",
    color: colors.ink,
  },
}));
