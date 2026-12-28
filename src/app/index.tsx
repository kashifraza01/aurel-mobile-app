import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "@/design-system";
import { Frame, useFrame, usePreferences } from "@/onboarding";

export default function Welcome() {
  const { height, width, bottom, top } = useFrame();
  const { user, editing } = usePreferences();
  if (user)
    return (
      <Redirect
        href={user.preferences && !editing ? "/home" : "/onboarding/style"}
      />
    );
  const size = Math.min(width * 0.124, 56);
  const hero = Math.max(
    360,
    Math.min(width * 1.6, height - bottom - size * 2 - 153),
  );
  return (
    <Frame>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom, flexGrow: 1 }}
      >
        <View style={{ height: hero }}>
          <Image
            source={require("../../assets/onboarding/editorial.png")}
            contentFit="fill"
            style={{ width: "100%", height: "100%" }}
          />
          <Text
            className="absolute w-full text-center font-display text-ink"
            style={{
              fontSize: width * 0.074,
              letterSpacing: width * 0.032,
              paddingLeft: width * 0.032,
              top: Math.min(top + 7, hero * 0.19 - width * 0.09),
            }}
          >
            AUREL
          </Text>
        </View>
        <View className="flex-1 justify-evenly px-6">
          <Text
            accessibilityRole="header"
            className="text-ink text-center"
            style={{
              fontFamily: "AurelItalic",
              fontSize: size,
              lineHeight: size * 1.01,
              letterSpacing: -1.8,
              marginTop: 8,
              marginBottom: 20,
            }}
          >
            {"Your wardrobe,\nreimagined."}
          </Text>
          <Button
            label="Get started"
            onPress={() => router.push("/register")}
          />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/login")}
            className="min-h-[48px] items-center justify-center"
          >
            <Text className="font-body text-[16px] text-ink">
              Already have an account?{" "}
              <Text className="font-strong text-olive underline">Log in</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Frame>
  );
}
