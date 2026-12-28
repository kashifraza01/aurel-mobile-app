import { useColors } from "@/appearance";
import { Image as Portrait } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Button, Icon } from "@/design-system";
import { Frame, looks, useFrame, usePreferences } from "@/onboarding";

const steps = [
  {
    route: "style",
    group: "styles",
    title: "Find your style",
    description: "Choose the looks that feel like you.",
  },
  {
    route: "colors",
    group: "palette",
    title: "Your color palette",
    description: "Select the colors you’re most drawn to.",
  },
  {
    route: "occasions",
    group: "occasions",
    title: "Dress for your day",
    description: "Choose the occasions you dress for most.",
  },
] as const;

const fabrics = [
  ["Ivory", "#EBDDC8"],
  ["Charcoal", "#302D2B"],
  ["Camel", "#B68754"],
  ["Olive", "#57532A"],
  ["Sage", "#A5A18A"],
  ["Espresso", "#49301F"],
  ["Burgundy", "#551817"],
  ["Terracotta", "#AC4D28"],
  ["Taupe", "#8B7964"],
] as const;
const occasions = [
  [
    "Everyday",
    "For your day-to-day life.",
    require("../../../assets/onboarding/everyday.jpg"),
  ],
  [
    "Work",
    "For the office or professional settings.",
    require("../../../assets/onboarding/work.jpg"),
  ],
  [
    "Date night",
    "For dinners, outings, and special dates.",
    require("../../../assets/onboarding/date.jpg"),
  ],
  [
    "Travel",
    "For trips, getaways, and on-the-go days.",
    require("../../../assets/onboarding/travel.jpg"),
  ],
  [
    "Events",
    "For celebrations and special occasions.",
    require("../../../assets/onboarding/events.jpg"),
  ],
  [
    "Active",
    "For workouts, walks, and active days.",
    require("../../../assets/onboarding/active.jpg"),
  ],
] as const;

function Mark({ checked = true }) {
  const colors = useColors();
  return (
    <View
      className={
        "h-[27px] w-[27px] rounded-full border items-center justify-center " +
        (checked ? "bg-olive border-cream" : "border-taupe")
      }
    >
      {checked && <Icon name="check" color={colors.white} size={16} />}
    </View>
  );
}

export default function Onboarding() {
  const { step } = useLocalSearchParams<{ step: string }>();
  const index = Math.max(
    0,
    steps.findIndex((item) => item.route === step),
  );
  const { group, title, description } = steps[index];
  const { width, top, bottom, available } = useFrame();
  const { choices, toggle, save, discard, user, logout } = usePreferences();
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const selected = choices[group];
  const compact = available < 700;
  const grid = Math.max(385, Math.min(640, available - (compact ? 228 : 254)));
  const diameter = Math.min(width * 0.2, Math.floor((grid * 0.66 - 115) / 3));
  function option(name: string) {
    return {
      accessibilityRole: "checkbox" as const,
      accessibilityLabel: name,
      accessibilityState: { checked: selected.includes(name) },
      "aria-checked": selected.includes(name),
      disabled: saving,
      onPress: () => toggle(group, name),
    };
  }
  async function next(skip = false) {
    if (saving) return;
    if (skip) selected.forEach((name) => toggle(group, name));
    if (index < 2) {
      router.push({
        pathname: "/onboarding/[step]",
        params: { step: steps[index + 1].route },
      });
      return;
    }
    setError(false);
    setSaving(true);
    try {
      await save(skip ? { ...choices, occasions: [] } : choices);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <Frame>
      <View style={{ paddingTop: top }} className="px-4">
        <View className="flex-row items-center justify-between h-[52px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              !index && !user?.preferences ? "Log out" : "Back"
            }
            disabled={saving}
            onPress={() =>
              index && router.canGoBack()
                ? router.back()
                : user?.preferences
                  ? discard()
                  : logout()
            }
            className="w-[48px] h-[48px] justify-center"
          >
            <Icon name="back" />
          </Pressable>
          <View className="items-center gap-3">
            <Text className="font-body text-ink text-[15px]">
              Step {index + 1} of 3
            </Text>
            <View className="flex-row gap-1">
              {steps.map((s, i) => (
                <View
                  key={s.route}
                  className={
                    "rounded-full w-[42px] h-[6px] " +
                    (i <= index ? "bg-olive" : "border border-line bg-surface")
                  }
                />
              ))}
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => next(true)}
            className="w-[48px] h-[48px] justify-center items-end"
          >
            <Text className="text-ink font-body text-[15px]">Skip</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 12 }}
      >
        <View
          className={compact ? "px-1 pt-1 pb-3 gap-1" : "px-1 pt-4 pb-6 gap-2"}
        >
          <Text
            accessibilityRole="header"
            className="font-display text-ink"
            style={{
              fontSize: width * 0.113,
              lineHeight: width * 0.13,
              letterSpacing: -1.9,
            }}
          >
            {title}
          </Text>
          <Text
            className="font-body text-ink"
            style={{ fontSize: width * 0.042 }}
          >
            {description}
          </Text>
        </View>
        {index === 0 && (
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {looks.map(([name, source]) => (
              <Pressable
                key={name}
                {...option(name)}
                className="w-[48.4%] overflow-hidden rounded-[14px] bg-surface"
                style={{ height: (grid - 24) / 3 }}
              >
                <Portrait
                  contentFit="cover"
                  contentPosition="top center"
                  style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                  }}
                  source={source}
                />
                <LinearGradient
                  colors={["#23160500", "#23160500", "#231605C0"]}
                  locations={[0, 0.56, 1]}
                  style={{ flex: 1, justifyContent: "flex-end", padding: 13 }}
                >
                  <Text className="text-[#FFFFFF] font-display text-[25px]">
                    {name}
                  </Text>
                </LinearGradient>
                {selected.includes(name) && (
                  <View className="absolute top-3 right-3">
                    <Mark />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}
        {index === 1 && (
          <View>
            <Image
              className="w-full rounded-[14px]"
              source={require("../../../assets/onboarding/rack.jpg")}
              style={{ width: "100%", height: grid * 0.34 }}
            />
            <View className="flex-row flex-wrap gap-y-3 mt-4">
              {fabrics.map(([name, color]) => (
                <Pressable
                  {...option(name)}
                  key={name}
                  style={{ width: "33.33%", alignItems: "center", gap: 4 }}
                >
                  <View
                    style={{
                      width: diameter,
                      height: diameter,
                      backgroundColor: color,
                    }}
                    className="rounded-full"
                  >
                    <Image
                      className="rounded-full"
                      style={{
                        width: diameter,
                        height: diameter,
                        opacity: 0.17,
                      }}
                      source={require("../../../assets/onboarding/texture.jpg")}
                    />
                    {selected.includes(name) && (
                      <View className="absolute right-[-3px] top-[-2px]">
                        <Mark />
                      </View>
                    )}
                  </View>
                  <Text className="font-body text-[15px] text-ink">{name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        {index === 2 && (
          <View className="gap-[9px]">
            {occasions.map(([name, copy, source]) => (
              <Pressable
                key={name}
                {...option(name)}
                style={{ minHeight: (grid - 45) / 6 }}
                className={
                  "flex-row rounded-[13px] border p-1 pr-3 items-center gap-3 " +
                  (selected.includes(name) ? "border-olive" : "border-line")
                }
              >
                <Image
                  source={source}
                  className="rounded-[9px] w-[31%] self-stretch"
                  style={{ width: "31%", height: (grid - 45) / 6 - 10 }}
                />
                <View className={compact ? "flex-1" : "flex-1 py-1"}>
                  <Text
                    className={
                      compact
                        ? "font-display text-[20px] leading-[22px] text-ink"
                        : "font-display text-[23px] leading-[26px] text-ink"
                    }
                  >
                    {name}
                  </Text>
                  <Text
                    className={
                      compact
                        ? "font-body text-[12px] leading-[14px] text-ink"
                        : "font-body text-[13px] leading-[16px] text-ink"
                    }
                  >
                    {copy}
                  </Text>
                </View>
                <Mark checked={selected.includes(name)} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <View className="px-5 pt-3" style={{ paddingBottom: bottom }}>
        {error && (
          <Text
            accessibilityRole="alert"
            className="text-ink text-center font-body mb-2"
          >
            Couldn’t save your choices. Please try again.
          </Text>
        )}
        <Button
          disabled={!selected.length || saving}
          onPress={() => next()}
          label={index === 2 ? "Create my wardrobe" : "Continue"}
        />
      </View>
    </Frame>
  );
}
