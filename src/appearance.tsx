import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type PropsWithChildren,
} from "react";
import { useColorScheme, View } from "react-native";
import { vars } from "nativewind";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";

void SplashScreen.preventAutoHideAsync().catch(() => {});
export const palette = {
  olive: "#545632",
  cream: "#F8F5EE",
  ink: "#22241D",
  taupe: "#82796A",
  line: "#E1DCD2",
  white: "#FFFFFF",
} as const;

const light = {
  ...palette,
  surface: "#F0E9DF",
  muted: "#62594C",
  danger: "#872820",
};

type Colors = Record<keyof typeof light, string>;
const dark: Colors = {
  cream: "#191A16",
  surface: "#272822",
  ink: "#FAF5EA",
  muted: "#D1C9B9",
  olive: "#CFD39C",
  line: "#514F45",
  taupe: "#BDB29F",
  white: "#14150F",
  danger: "#FFA99A",
};
const lightVars = vars(light);
const darkVars = vars(dark);
const key = "aurel.appearance";
export const modes = ["System", "Light", "Dark"] as const;
type Mode = (typeof modes)[number];
const AppearanceContext = createContext<{
  colors: Colors;
  mode: Mode;
  change: (mode: Mode) => void;
  failed: boolean;
}>({ colors: light, mode: "System", change: () => {}, failed: false });
export const useAppearance = () => useContext(AppearanceContext);
export const useColors = () => useAppearance().colors;
export function themed<T>(create: (colors: Colors) => T) {
  const day = create(light);
  const night = create(dark);
  return function useStyles() {
    return useColors() === dark ? night : day;
  };
}
export function AppearanceProvider({
  children,
  ready,
}: PropsWithChildren<{ ready: boolean }>) {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .catch(() => null)
      .then((value) => {
        if (active)
          setMode(value === "Light" || value === "Dark" ? value : "System");
      });
    return () => {
      active = false;
    };
  }, []);
  function change(next: Mode) {
    setMode(next);
    setFailed(false);
    void AsyncStorage.setItem(key, next).catch(() => setFailed(true));
  }
  if (!ready || !mode) return null;
  const night = mode === "Dark" || (mode === "System" && system === "dark");
  const colors = night ? dark : light;
  return (
    <AppearanceContext.Provider value={{ colors, mode, change, failed }}>
      <View
        onLayout={() => {
          void SplashScreen.hideAsync().catch(() => {});
        }}
        style={[
          night ? darkVars : lightVars,
          { flex: 1, backgroundColor: colors.cream },
        ]}
      >
        <StatusBar style={night ? "light" : "dark"} />
        {children}
      </View>
    </AppearanceContext.Provider>
  );
}
