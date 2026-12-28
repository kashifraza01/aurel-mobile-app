import { themed, useColors } from "@/appearance";
import { CircleCheck, X } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";


export function DeletionNotice({
  count,
  dismiss,
}: {
  count: number;
  dismiss: () => void;
}) {
  const styles = useLocalStyles();
  const colors = useColors();
  const { top } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  useEffect(() => {
    const timer = setTimeout(dismiss, 4500);
    return () => clearTimeout(timer);
  }, [dismiss]);
  const message = count === 1 ? "1 piece deleted" : count + " pieces deleted";
  return (
    <View pointerEvents="box-none" style={[styles.position, { top: top + 10 }]}>
      <Animated.View
        entering={reduced ? undefined : FadeInUp.duration(180)}
        exiting={reduced ? undefined : FadeOutUp.duration(140)}
        style={styles.toast}
      >
        <CircleCheck color={colors.cream} size={22} strokeWidth={1.8} />
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.message}
        >
          {message}
        </Text>
        <Pressable
          accessibilityLabel="Dismiss confirmation"
          accessibilityRole="button"
          onPress={dismiss}
          style={styles.close}
        >
          <X color={colors.cream} size={19} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const useLocalStyles = themed((colors) => StyleSheet.create({
  position: {
    position: "absolute",
    left: 18,
    right: 18,
    zIndex: 10,
    alignItems: "center",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.olive,
    paddingLeft: 16,
    paddingRight: 4,
    minHeight: 54,
    width: "100%",
    maxWidth: 400,
    borderRadius: 16,
    boxShadow: "0 6px 18px #25231029",
  },
  message: {
    flex: 1,
    color: colors.cream,
    fontFamily: "AurelBold",
    fontSize: 15,
    paddingVertical: 8,
  },
  close: {
    height: 44,
    width: 44,
    justifyContent: "center",
    alignItems: "center",
  },
}));
