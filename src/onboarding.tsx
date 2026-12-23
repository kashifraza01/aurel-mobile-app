import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const looks = [
  ["Classic", require("../assets/onboarding/classic.jpg")],
  ["Minimal", require("../assets/onboarding/minimal.jpg")],
  ["Casual", require("../assets/onboarding/casual.jpg")],
  ["Tailored", require("../assets/onboarding/tailored.jpg")],
  ["Sporty", require("../assets/onboarding/sporty.jpg")],
  ["Bohemian", require("../assets/onboarding/bohemian.jpg")],
] as const;

export type Preferences = {
  styles: string[];
  palette: string[];
  occasions: string[];
};
const initial: Preferences = {
  styles: ["Classic", "Minimal"],
  palette: ["Ivory", "Camel", "Olive"],
  occasions: ["Everyday", "Work", "Travel"],
};
const key = "aurel.preferences.v1";

async function readPreferences(): Promise<Preferences | null> {
  const stored = await AsyncStorage.getItem(key);
  if (!stored) return null;
  const parsed = JSON.parse(stored);
  if (
    !Object.keys(initial).every(
      (k) =>
        Array.isArray(parsed?.[k]) &&
        parsed[k].every((v: unknown) => typeof v === "string"),
    )
  )
    return null;
  return parsed;
}
function useProfile() {
  const [choices, setChoices] = useState(initial);
  useEffect(() => {
    let active = true;
    readPreferences()
      .then((saved) => {
        if (active && saved)
          setChoices((current) => (current === initial ? saved : current));
      })
      .catch(() => {
        // Keep the initial choices available if storage is temporarily unavailable.
      });
    return () => {
      active = false;
    };
  }, []);
  function toggle(group: keyof Preferences, name: string) {
    setChoices((prev) => {
      const values = prev[group];
      return {
        ...prev,
        [group]: values.includes(name)
          ? values.filter((x) => x !== name)
          : [...values, name],
      };
    });
  }
  async function save(profile: Preferences) {
    await AsyncStorage.setItem(key, JSON.stringify(profile));
    setChoices(profile);
  }
  async function restore() {
    const saved = await readPreferences();
    if (!saved) return false;
    setChoices(saved);
    return true;
  }
  return { choices, toggle, save, restore };
}
const ProfileContext = createContext<ReturnType<typeof useProfile> | null>(
  null,
);
export function ProfileProvider({ children }: PropsWithChildren) {
  const profile = useProfile();
  return (
    <ProfileContext.Provider value={profile}>
      {children}
    </ProfileContext.Provider>
  );
}
export function usePreferences() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw Error("ProfileProvider is missing");
  return ctx;
}

const subscribe = () => () => {};
export function useFrame() {
  const viewport = useWindowDimensions();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { width, height } = hydrated ? viewport : { width: 390, height: 844 };
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, height >= 800 ? 44 : 18);
  const bottom = Math.max(insets.bottom, height >= 800 ? 36 : 16);
  return {
    width: Math.min(width, 480),
    height,
    top,
    bottom,
    available: height - top - bottom,
  };
}
export function Frame({ children }: PropsWithChildren) {
  return (
    <View className="flex-1 bg-surface items-center">
      <View className="w-full max-w-[480px] flex-1 bg-cream overflow-hidden">
        {children}
      </View>
    </View>
  );
}
