import { LinearGradient } from "expo-linear-gradient";
import { View } from "react-native";

const brass = [
  "#6b390c",
  "#c38537",
  "#ffe4aa",
  "#edbd69",
  "#91511b",
  "#522604",
  "#a76b2e",
] as const;
export function Rail({ top }: { top: number }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: "2.5%",
        right: "2.5%",
        top: top - 4,
        height: 8,
        justifyContent: "center",
      }}
    >
      {(["left", "right"] as const).map((side) => (
        <LinearGradient
          key={side}
          colors={brass}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            position: "absolute",
            [side]: 0,
            width: 19,
            height: 32,
            borderRadius: 14,
            borderColor: "#915823",
            borderWidth: 1,
            boxShadow: "1px 5px 7px #55260644",
          }}
        />
      ))}
      <LinearGradient
        colors={brass}
        locations={[0, 0.14, 0.32, 0.48, 0.72, 0.9, 1]}
        style={{
          marginHorizontal: 7,
          height: 8,
          borderRadius: 4,
          boxShadow: "0px 6px 6px #55260655",
        }}
      />
    </View>
  );
}
