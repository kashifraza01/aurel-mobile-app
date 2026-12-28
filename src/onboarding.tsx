import {
  emailAuth,
  Expired,
  keep,
  profile,
  restoreToken,
  type Profile,
  type Settings,
} from "./auth";
import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
function useProfile() {
  const [session, setSession] = useState<{
    token: string;
    user: Profile;
  } | null>(null);
  const [choices, setChoices] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [closetRevision, setClosetRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const token = await restoreToken();
        if (!token) return;
        const user = await profile(token);
        if (active) {
          setChoices(user.preferences ?? initial);
          setSession({ token, user });
        }
      } catch (e) {
        if (active && e instanceof Expired)
          await Promise.allSettled([
            keep(null),
            Image.clearMemoryCache(),
            Image.clearDiskCache(),
          ]);
        else if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void boot();
    return () => {
      active = false;
    };
  }, [retry]);
  async function login(token: string) {
    const user = await profile(token);
    await keep(token);
    setChoices(user.preferences ?? initial);
    setSession({ token, user });
  }
  const token = session?.token;
  const email = session?.user.email;
  const saving = useRef(false);
  const epoch = useRef(0);
  const logout = useCallback(async () => {
    epoch.current++;
    setLoading(true);
    setEditing(false);
    setSession(null);
    setChoices(initial);
    setClosetRevision(0);
    setFailed(false);
    if (token) void emailAuth("sign-out", {}, token).catch(() => {});
    await Promise.allSettled([
      keep(null).catch(() => setFailed(true)),
      AsyncStorage.removeItem("aurel.try-on.pending." + email),
      Image.clearMemoryCache(),
      Image.clearDiskCache(),
    ]);
    setLoading(false);
  }, [token, email]);
  function reload() {
    setLoading(true);
    setFailed(false);
    setRetry((x) => x + 1);
  }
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
  async function save(
    values: Preferences,
    changes?: { name?: string; settings?: Settings },
  ) {
    if (!session) throw new Expired();
    if (saving.current) throw new Error("A profile update is in progress.");
    saving.current = true;
    const currentEpoch = epoch.current;
    try {
      const user = await profile(session.token, values, changes);
      if (epoch.current !== currentEpoch) return;
      if (!user.preferences || (changes?.settings && !user.settings))
        throw new Error("Profile update unavailable.");
      setEditing(false);
      setChoices(user.preferences ?? values);
      setSession((current) =>
        current?.token === session.token ? { ...current, user } : current,
      );
    } catch (e) {
      if (epoch.current === currentEpoch && e instanceof Expired)
        await logout();
      throw e;
    } finally {
      saving.current = false;
    }
  }
  function discard() {
    setEditing(false);
    setChoices(session?.user.preferences ?? initial);
  }
  const refreshCloset = useCallback(
    () => setClosetRevision((revision) => revision + 1),
    [],
  );
  return {
    token,
    closetRevision,
    refreshCloset,
    editing,
    edit: () => {
      setChoices(session?.user.preferences ?? initial);
      setEditing(true);
    },
    choices,
    toggle,
    save,
    login,
    logout,
    user: session?.user,
    loading,
    failed,
    reload,
    discard,
  };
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
