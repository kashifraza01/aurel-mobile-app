import { themed, useColors } from "@/appearance";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react-native";
import { Frame, useFrame, usePreferences } from "@/onboarding";

import { Expired } from "@/auth";
import { ImportError, request } from "@/closet-api";
import { useCloset } from "@/use-closet";
import { useSelection } from "@/wardrobe/selection";
import { lookProducts, productName } from "@/wardrobe/products";
import { Collage } from "@/style-me/collage";
import { styleAction } from "@/style-me/action";
import { useTryStyles } from "@/try-on/views";

const occasions = [
  ["Brunch", require("@/assets/style-me/brunch.jpg")],
  ["Work", require("@/assets/style-me/work.jpg")],
  ["Date night", require("@/assets/style-me/date-night.jpg")],
  ["Party", require("@/assets/style-me/party.jpg")],
  ["Travel", require("@/assets/style-me/travel.jpg")],
  ["Wedding", require("@/assets/style-me/wedding.jpg")],
  ["Gym", require("@/assets/style-me/gym.jpg")],
  ["Vacation", require("@/assets/style-me/vacation.jpg")],
  ["Cinema", require("@/assets/style-me/cinema.jpg")],
  ["Birthday", require("@/assets/style-me/birthday.jpg")],
  ["Graduation", require("@/assets/style-me/graduation.jpg")],
  ["Picnic", require("@/assets/style-me/picnic.jpg")],
] as const;
const vibes = ["Relaxed", "Chic", "Minimal", "Bold", "Elegant"];
type Suggestions = { looks: string[][]; tips?: string[] };

export default function StyleMe() {
  const { choices } = usePreferences();
  // Only reset the draft when saved preferences actually change.
  return <StyleDraft key={JSON.stringify(choices)} />;
}

function StyleDraft() {
  const s = useTryStyles();
  const styles = useLocalStyles();
  const c = useColors();
  const { top, width, available } = useFrame();
  const { token, logout, choices } = usePreferences();
  const closet = useCloset();
  const { ready, setCurated, curated } = useSelection();
  const [vibe, setVibe] = useState(
    () =>
      choices.styles.find((value) => vibes.includes(value)) ??
      (
        {
          Classic: "Elegant",
          Tailored: "Chic",
          Casual: "Relaxed",
          Sporty: "Relaxed",
          Bohemian: "Bold",
        } as Record<string, string>
      )[choices.styles[0]] ??
      "Chic",
  );
  const [occasion, setOccasion] = useState(
    () =>
      choices.occasions.find((value) =>
        occasions.some(([name]) => name === value),
      ) ??
      ({ Active: "Gym", Events: "Party" } as Record<string, string>)[
        choices.occasions[0]
      ] ??
      "Brunch",
  );
  const [expanded, expand] = useState(false);
  const [advice, setAdvice] = useState(false);
  const [data, setData] = useState<Suggestions>();
  const [selected, select] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  const reset = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setError("");
    setData(undefined);
    select([]);
  }, []);
  useFocusEffect(
    useCallback(() => {
      const handler = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!data && !pending.current) return false;
        reset();
        return true;
      });
      return () => {
        handler.remove();
      };
    }, [data, reset]),
  );
  useFocusEffect(
    useCallback(
      () => () => {
        if (pending.current) reset();
      },
      [reset],
    ),
  );
  async function suggest() {
    if (!token || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await request<Suggestions>(
        "/style-me",
        token,
        controller.signal,
        { occasion, vibe, advice },
      );
      if (!controller.signal.aborted) {
        if (
          !Array.isArray(result?.looks) ||
          !result.looks.length ||
          result.looks.some(
            (group) =>
              !Array.isArray(group) ||
              group.length < 2 ||
              group.some((id) => typeof id !== "string"),
          )
        ) {
          throw new ImportError(
            "No outfits came back. Try another vibe or occasion.",
          );
        }
        setData(result);
        select([]);
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof Expired) void logout();
      else
        setError(
          e instanceof ImportError
            ? e.message
            : "Couldn’t style your closet. Try again.",
        );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  const short = closet.items.length < 2;
  const stale = data?.looks.some(
    (group) => lookProducts(closet.items, group).length !== group.length,
  );
  const cardWidth = (width - 46) / 2;
  const tile = (width - 62) / 4;
  function confirm() {
    if (!data || !selected.length || stale || !ready) return;
    setCurated({ occasion, vibe, looks: selected.map((i) => data.looks[i]) });
    router.navigate({
      pathname: "/try-on",
      params: { review: String(Date.now()) },
    });
  }
  const action = styleAction({
    ready,
    busy,
    short,
    occasion,
    loading: closet.loading,
    closetError: closet.error,
    stale: !!stale,
    results: !!data,
    selected: selected.length,
    updating: !!curated,
  });
  const disabled = action.kind === "wait" || action.kind === "select";
  const extra = occasions.slice(8).find(([name]) => name === occasion);
  const visibleOccasions = expanded
    ? occasions
    : extra
      ? [...occasions.slice(0, 7), extra]
      : occasions.slice(0, 8);
  function statusMessage() {
    if (action.kind === "wait") return "";
    if (closet.error) return "Couldn’t refresh your closet.";
    if (short) return "Add at least two pieces to get styled.";
    if (error) return error;
    if (stale) return "Your closet changed. Refresh these looks.";
    if (!data) return "";
    if (selected.length === 2 && data.looks.length > 2)
      return "Two looks selected. Deselect one to change it.";
    return selected.length + " of " + data.looks.length + " looks selected";
  }
  const message = statusMessage();
  return (
    <Frame>
      <View style={{ paddingTop: top, flex: 1 }}>
        <View
          style={{ height: 48, justifyContent: "center", alignItems: "center" }}
        >
          <Text
            style={{
              fontFamily: "AurelSerif",
              letterSpacing: 9,
              paddingLeft: 9,
              fontSize: 22,
              color: c.ink,
            }}
          >
            AUREL
          </Text>
          {(data || busy) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={reset}
              style={{ position: "absolute", left: 14 }}
              hitSlop={12}
            >
              <ChevronLeft size={25} color={c.ink} />
            </Pressable>
          )}
        </View>
        <ScrollView
          key={data ? "results" : "mood"}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 10 }}
        >
          {!data ? (
            <View>
              <View
                style={{
                  height: Math.max(
                    128,
                    Math.min(width * 0.445, available * 0.24),
                  ),
                  justifyContent: "center",
                  paddingHorizontal: 22,
                }}
              >
                <Image
                  source={require("@/assets/style-me/hero.jpg")}
                  style={StyleSheet.absoluteFill}
                />
                <Text
                  style={{
                    color: "#F8F5EE",
                    fontFamily: "AurelItalic",
                    fontSize: 40,
                  }}
                >
                  Your vibe
                </Text>
                <Text
                  style={[
                    s.copy,
                    { color: "#F8F5EE", width: "55%", marginTop: 5 },
                  ]}
                >
                  Set the mood, occasion, and let AUREL style you.
                </Text>
              </View>
              <View style={{ paddingHorizontal: 19 }}>
                {!!(choices.styles.length + choices.palette.length) && (
                  <Text style={[s.copy, { color: c.muted, marginBottom: 10 }]}>
                    {[...choices.styles, ...choices.palette].join(" · ")}
                  </Text>
                )}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    flexGrow: 1,
                    gap: 6,
                    justifyContent: "space-between",
                    paddingVertical: 14,
                  }}
                >
                  {vibes.map((name) => (
                    <Pressable
                      key={name}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: vibe === name }}
                      disabled={busy}
                      onPress={() => {
                        setVibe(name);
                        setError("");
                      }}
                      style={[
                        styles.chip,
                        { paddingHorizontal: width < 390 ? 8 : 12 },
                        vibe === name && styles.active,
                      ]}
                    >
                      <Text
                        style={[styles.small, vibe === name && styles.light]}
                      >
                        {name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <View
                  style={[
                    s.row,
                    s.line,
                    { justifyContent: "space-between", paddingBottom: 12 },
                  ]}
                >
                  <Text style={styles.heading}>Occasion</Text>
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={9}
                    style={[s.row, { gap: 3 }]}
                    onPress={() => expand(!expanded)}
                  >
                    <Text
                      style={[
                        styles.small,
                        { fontFamily: "AurelBold", color: c.olive },
                      ]}
                    >
                      {expanded ? "Show less" : "See all"}
                    </Text>
                    <ChevronRight size={16} color={c.ink} />
                  </Pressable>
                </View>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    columnGap: 7,
                    rowGap: 12,
                  }}
                >
                  {visibleOccasions.map(([name, asset]) => {
                    const active = occasion === name;
                    return (
                      <Pressable
                        key={name}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        disabled={busy}
                        onPress={() => {
                          setOccasion(name);
                          setError("");
                        }}
                        style={[
                          styles.tile,
                          { width: tile },
                          active && styles.active,
                        ]}
                      >
                        <Image
                          source={asset}
                          style={{
                            width: "100%",
                            aspectRatio: 1,
                            borderRadius: 8,
                          }}
                        />
                        <Text
                          style={[
                            styles.small,
                            {
                              paddingVertical: 6,
                              textAlign: "center",
                              fontSize: width < 370 ? 11 : 13,
                            },
                            active && styles.light,
                          ]}
                        >
                          {name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={[styles.switch, { marginTop: 16 }]}>
                  {["Virtual try-on", "AI Stylist"].map((name, i) => (
                    <Pressable
                      key={name}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: advice === !!i }}
                      disabled={busy}
                      onPress={() => {
                        setAdvice(!!i);
                        setError("");
                      }}
                      style={[styles.mode, advice === !!i && styles.active]}
                    >
                      <Text
                        style={[styles.small, advice === !!i && styles.light]}
                      >
                        {name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {advice && (
                  <Text style={[s.copy, { marginTop: 8, textAlign: "center" }]}>
                    Include a styling tip with each outfit.
                  </Text>
                )}
              </View>
            </View>
          ) : (
            <View style={{ paddingHorizontal: 18, gap: 12 }}>
              <View style={{ alignItems: "center", marginVertical: 8 }}>
                <Text
                  style={[
                    s.title,
                    { fontFamily: "AurelItalic", textAlign: "center" },
                  ]}
                >
                  {occasion} · {vibe}
                </Text>
                <Text style={s.copy}>AI-curated looks from your closet</Text>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
                {data.looks.map((group, i) => {
                  const pieces = lookProducts(closet.items, group);
                  const active = selected.includes(i);
                  const disabled =
                    !!stale || (!active && selected.length === 2);
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="checkbox"
                      accessibilityLabel={
                        "Look " +
                        (i + 1) +
                        ": " +
                        pieces.map(productName).join(", ")
                      }
                      accessibilityState={{ checked: active, disabled }}
                      disabled={disabled}
                      onPress={() =>
                        select((current) =>
                          current.includes(i)
                            ? current.filter((j) => j !== i)
                            : current.length < 2
                              ? [...current, i]
                              : current,
                        )
                      }
                      style={[
                        styles.card,
                        { width: cardWidth },
                        active && { borderColor: c.olive },
                      ]}
                    >
                      <View
                        style={{
                          height: Math.min(
                            cardWidth * 1.22,
                            Math.max(155, (available - 305) / 2),
                          ),
                        }}
                      >
                        <Collage pieces={pieces} />
                      </View>
                      {advice && data.tips?.[i] && (
                        <Text
                          style={[
                            s.copy,
                            { fontSize: 13, lineHeight: 18, padding: 8 },
                          ]}
                        >
                          {data.tips[i]}
                        </Text>
                      )}
                      <View style={[styles.check, active && styles.active]}>
                        {active && <Check size={16} color={c.white} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>
        <View
          style={{
            backgroundColor: c.cream,
            borderTopWidth: 1,
            borderTopColor: c.line,
            paddingHorizontal: 20,
            paddingBottom: 10,
            paddingTop: 10,
            gap: 8,
          }}
        >
          {!!message && (
            <Text
              accessibilityLiveRegion="polite"
              style={[s.copy, { textAlign: "center", fontSize: 14 }]}
            >
              {message}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled, busy: action.kind === "wait" }}
            disabled={disabled}
            onPress={() => {
              switch (action.kind) {
                case "retry":
                  return closet.refresh();
                case "closet":
                  return router.navigate("/closet");
                case "suggest":
                  return void suggest();
                case "confirm":
                  return confirm();
              }
            }}
            android_ripple={{ color: "#FFFFFF29" }}
            style={[styles.action, disabled && styles.inactive]}
          >
            {action.kind === "wait" && <ActivityIndicator color={c.white} />}
            {action.kind === "suggest" && (
              <Sparkles size={18} color={c.white} />
            )}
            <Text
              style={{
                fontFamily: "AurelBold",
                color: c.white,
                fontSize: 15,
                flexShrink: 1,
              }}
            >
              {action.label}
            </Text>
            {!disabled && <ArrowRight size={20} color={c.white} />}
          </Pressable>
        </View>
      </View>
    </Frame>
  );
}
const useLocalStyles = themed((c) =>
  StyleSheet.create({
    heading: { fontFamily: "AurelSerif", fontSize: 25, color: c.ink },
    chip: {
      borderWidth: 1,
      borderColor: c.taupe,
      backgroundColor: c.white,
      borderRadius: 24,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    small: { fontFamily: "AurelSans", fontSize: 14, color: c.ink },
    light: { color: c.white, fontFamily: "AurelBold" },
    tile: {
      backgroundColor: c.surface,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: c.surface,
      overflow: "hidden",
    },
    switch: {
      borderRadius: 25,
      borderWidth: 1,
      borderColor: c.taupe,
      backgroundColor: c.white,
      flexDirection: "row",
      padding: 3,
    },
    mode: {
      flex: 1,
      borderRadius: 25,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    active: { backgroundColor: c.olive, borderColor: c.olive },
    inactive: { backgroundColor: c.muted },
    action: {
      backgroundColor: c.olive,
      borderRadius: 28,
      minHeight: 50,
      paddingVertical: 10,
      overflow: "hidden",
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    card: {
      borderRadius: 12,
      backgroundColor: c.surface,
      borderWidth: 2,
      borderColor: "transparent",
      padding: 2,
    },
    check: {
      position: "absolute",
      top: 7,
      right: 7,
      borderRadius: 13,
      width: 24,
      height: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.taupe,
      backgroundColor: c.cream,
    },
  }),
);
