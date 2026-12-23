import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Button, colors } from "@/design-system";
import { Frame, useFrame, usePreferences } from "@/onboarding";

export default function Welcome() {
  const { height, width, bottom, top } = useFrame();
  const { restore } = usePreferences();
  const [message, setMessage] = useState("");
  const size = Math.min(57, width * 0.126);
  const hero = Math.max(355, height - bottom - size * 2 - 104);
  async function login() {
    try {
      if (await restore()) router.push("/wardrobe");
      else
        setMessage(
          "No wardrobe saved on this device yet. Tap Get started to create one.",
        );
    } catch {
      setMessage("Couldn't open your saved wardrobe. Please try again.");
    }
  }
  return (
    <Frame>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom }}
      >
        <View style={{ height: hero }} className="overflow-hidden">
          <Image
            source={require("../../assets/onboarding/welcome.jpg")}
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: "125%",
              height: "125%",
            }}
            resizeMode="cover"
          />
          <LinearGradient
            colors={[colors.cream + "99", colors.cream + "00"]}
            style={{
              position: "absolute",
              top: 0,
              width: "100%",
              height: "30%",
            }}
          />
          <Text
            className="font-display text-ink text-center"
            style={{
              marginTop: top + 16,
              fontSize: width * 0.094,
              letterSpacing: width * 0.037,
              paddingLeft: width * 0.037,
            }}
          >
            AUREL
          </Text>
          <View
            className="absolute border-cream border-[3px] bg-cream shadow-md"
            style={{
              width: "43%",
              height: "48%",
              top: "34%",
              right: "-2%",
              transform: [{ rotate: "6deg" }],
            }}
          >
            <Image
              source={require("../../assets/onboarding/inset.jpg")}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          </View>
          <LinearGradient
            colors={[colors.cream + "00", colors.cream]}
            style={{
              position: "absolute",
              bottom: -1,
              width: "100%",
              height: "15%",
            }}
          />
        </View>
        <View className="px-6" style={{ marginTop: -23 }}>
          <Text
            accessibilityRole="header"
            className="font-display text-ink px-2"
            style={{ fontSize: size, lineHeight: size, letterSpacing: -1.8 }}
          >
            {"Your wardrobe,\nreimagined."}
          </Text>
          <Text
            className="font-body text-ink text-center mt-3 mb-5"
            style={{ fontSize: Math.min(17, width * 0.039) }}
          >
            Discover new looks with the clothes you own.
          </Text>
          <Button
            label="Get started"
            onPress={() => {
              setMessage("");
              router.push("/onboarding/style");
            }}
          />
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Log in"
            onPress={login}
            className="min-h-[44px] flex-row items-center justify-center gap-2"
          >
            <Text className="font-body text-[15px] text-ink">
              Already a member?
            </Text>
            <Text className="font-strong text-[15px] text-olive underline">
              Log in
            </Text>
          </Pressable>
          {!!message && (
            <Text
              accessibilityRole="alert"
              className="font-body text-center text-muted"
            >
              {message}
            </Text>
          )}
        </View>
      </ScrollView>
    </Frame>
  );
}
