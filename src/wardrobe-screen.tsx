import type { PropsWithChildren } from "react";
import { ScrollView, Text } from "react-native";
import { Frame, useFrame } from "@/onboarding";

export function WardrobeScreen({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  const { top } = useFrame();
  return (
    <Frame>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: top + 12,
          paddingHorizontal: 22,
          paddingBottom: 28,
          gap: 20,
        }}
      >
        <Text
          className="font-display text-center text-ink text-[23px]"
          style={{ letterSpacing: 10, paddingLeft: 10 }}
        >
          AUREL
        </Text>
        <Text
          accessibilityRole="header"
          className="text-ink text-[42px]"
          style={{ fontFamily: "AurelItalic", letterSpacing: -1 }}
        >
          {title}
        </Text>
        {children}
      </ScrollView>
    </Frame>
  );
}
