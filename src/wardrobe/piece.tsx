import { useColors } from "@/appearance";
import { Image } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";


type Props = {
  uri: string;
  align?: "top" | "bottom" | "center";
  shadow?: boolean;
  onResult?: (loaded: boolean) => void;
};

// Render the same transparent cutout behind the product as a soft, offset shadow.
export function Piece({
  uri,
  align = "center",
  shadow = false,
  onResult,
}: Props) {
  const colors = useColors();
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const image = {
    source: { uri },
    contentFit: "contain" as const,
    contentPosition: align,
    cachePolicy: "memory-disk" as const,
    accessible: false,
  };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      {shadow && state === "ready" && (
        <Image
          {...image}
          style={[StyleSheet.absoluteFill, styles.shadow]}
          blurRadius={5}
          tintColor="#482905"
        />
      )}
      <Image
        {...image}
        style={StyleSheet.absoluteFill}
        onLoad={() => {
          setState("ready");
          onResult?.(true);
        }}
        onError={() => {
          setState("error");
          onResult?.(false);
        }}
      />
      {state === "loading" && (
        <ActivityIndicator size="small" color={colors.olive} />
      )}
      {state === "error" && <ImageOff size={23} color={colors.muted} />}
    </View>
  );
}
const styles = StyleSheet.create({
  center: { justifyContent: "center", alignItems: "center" },
  shadow: { opacity: 0.24, transform: [{ translateY: 7 }, { translateX: 4 }] },
});
