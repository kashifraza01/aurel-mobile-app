import { themed, useColors } from "@/appearance";
import { Image, useImage, type ImageRef } from "expo-image";
import { Minus, Plus, X, ZoomIn } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fitImage, zoomAt, type Size, type Transform } from "./zoom-geometry";

type Photo = { uri: string; label: string };

// Place over a large preview. Only mount the high resolution copy while open.
// The outer image keeps its parent ScrollView's normal swipe behavior.
export function ZoomTarget({ uri, label }: Photo) {
  const styles = useLocalStyles();
  const c = useColors();
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        testID={"zoom-" + label}
        accessibilityRole="button"
        accessibilityLabel={"Zoom in on " + label}
        style={styles.target}
        onPress={() => setOpen(true)}
      >
        <View style={styles.zoom}>
          <ZoomIn size={21} color={c.ink} strokeWidth={1.8} />
        </View>
      </Pressable>
      {open && (
        <Modal
          visible
          animationType={reduced ? "none" : "fade"}
          onRequestClose={close}
          presentationStyle="fullScreen"
        >
          <GestureHandlerRootView style={styles.root}>
            <Viewer uri={uri} label={label} close={close} />
          </GestureHandlerRootView>
        </Modal>
      )}
    </>
  );
}

function Viewer({ uri, label, close }: Photo & { close: () => void }) {
  const styles = useLocalStyles();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [retry, setRetry] = useState<() => void>();
  const image = useImage(uri, {
    maxWidth: 2400,
    maxHeight: 2400,
    onError: (_, reload) => setRetry(() => reload),
  });
  return (
    <View
      accessibilityViewIsModal
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.title}>
            {label}
          </Text>
          <Text style={styles.hint}>Pinch or double-tap to zoom</Text>
        </View>
        <Pressable
          testID="close-image"
          accessibilityLabel="Close image"
          accessibilityRole="button"
          onPress={close}
          style={styles.icon}
        >
          <X size={24} color={c.ink} />
        </Pressable>
      </View>
      {image ? (
        <InteractivePhoto key={width + ":" + height} image={image} />
      ) : (
        <View style={styles.center}>
          {retry ? (
            <>
              <Text style={styles.hint}>Couldn’t load the image.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setRetry(undefined);
                  retry();
                }}
                style={styles.reset}
              >
                <Text style={styles.buttonText}>Retry</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={c.olive} size="large" />
          )}
        </View>
      )}
    </View>
  );
}

const identity: Transform = { scale: 1, x: 0, y: 0 };

function InteractivePhoto({ image }: { image: ImageRef }) {
  const styles = useLocalStyles();
  const c = useColors();
  const [view, setView] = useState<Size>({ width: 0, height: 0 });
  const fitted = fitImage(view, image);
  const current = useSharedValue(identity);
  const start = useSharedValue(identity);
  const focus = useSharedValue({ x: 0, y: 0 });
  const reduced = useReducedMotion();
  const pinch = usePinchGesture({
    onActivate: (event) => {
      cancelAnimation(current);
      start.set(current.get());
      focus.set({
        x: event.focalX - view.width / 2,
        y: event.focalY - view.height / 2,
      });
    },
    onUpdate: (event) => {
      const point = focus.get();
      const origin = start.get();
      current.set(
        zoomAt(
          view,
          fitted,
          origin,
          origin.scale * event.scale,
          point.x,
          point.y,
          event.focalX - view.width / 2 - point.x,
          event.focalY - view.height / 2 - point.y,
        ),
      );
    },
  });
  const pan = usePanGesture({
    averageTouches: true,
    minDistance: 4,
    onActivate: () => cancelAnimation(current),
    onUpdate: (event) => {
      if (event.numberOfPointers !== 1) return;
      const value = current.get();
      current.set(
        zoomAt(
          view,
          fitted,
          value,
          value.scale,
          0,
          0,
          event.changeX,
          event.changeY,
        ),
      );
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDistance: 12,
    onActivate: (event) => {
      const value = current.get();
      const target = zoomAt(
        view,
        fitted,
        value,
        value.scale > 1 ? 1 : 2.5,
        event.x - view.width / 2,
        event.y - view.height / 2,
      );
      current.set(reduced ? target : withTiming(target, { duration: 190 }));
    },
  });
  const gestures = useSimultaneousGestures(pinch, pan, doubleTap);
  const transform = useAnimatedStyle(() => {
    const { x, y, scale } = current.get();
    return { transform: [{ translateX: x }, { translateY: y }, { scale }] };
  });
  function change(factor: number) {
    const value = current.get();
    const next = zoomAt(view, fitted, value, value.scale * factor);
    current.set(reduced ? next : withTiming(next, { duration: 160 }));
  }
  return (
    <>
      <GestureDetector gesture={gestures} touchAction="none">
        <Animated.View
          style={styles.canvas}
          onLayout={({
            nativeEvent: {
              layout: { width, height },
            },
          }) => setView({ width, height })}
        >
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, transform]}
          >
            <Image
              source={image}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
            />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      <View style={styles.controls}>
        <Pressable
          testID="zoom-out"
          accessibilityLabel="Zoom out"
          accessibilityRole="button"
          style={styles.icon}
          onPress={() => change(1 / 1.5)}
        >
          <Minus color={c.ink} size={21} />
        </Pressable>
        <Pressable
          testID="zoom-reset"
          accessibilityLabel="Reset zoom"
          accessibilityRole="button"
          style={styles.reset}
          onPress={() => change(0)}
        >
          <Text style={styles.buttonText}>Reset</Text>
        </Pressable>
        <Pressable
          testID="zoom-in"
          accessibilityLabel="Zoom in"
          accessibilityRole="button"
          style={styles.icon}
          onPress={() => change(1.5)}
        >
          <Plus color={c.ink} size={21} />
        </Pressable>
      </View>
    </>
  );
}

const useLocalStyles = themed((c) => StyleSheet.create({
  target: {
    ...StyleSheet.absoluteFill,
    alignItems: "flex-end",
    padding: 8,
  },
  zoom: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#493D2726",
  },
  root: { flex: 1, backgroundColor: c.cream },
  header: {
    flexDirection: "row",
    gap: 12,
    paddingLeft: 20,
    paddingRight: 10,
    paddingVertical: 6,
    alignItems: "center",
  },
  title: { fontSize: 24, fontFamily: "AurelSerif", color: c.ink },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  hint: {
    fontFamily: "AurelSans",
    fontSize: 14,
    color: c.muted,
  },
  canvas: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: c.surface,
    alignItems: "center",
  },
  controls: {
    marginTop: 10,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
    gap: 6,
    borderRadius: 30,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  reset: {
    minHeight: 44,
    paddingHorizontal: 19,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: c.olive,
  },
  buttonText: { color: c.cream, fontFamily: "AurelBold", fontSize: 14 },
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
}));
