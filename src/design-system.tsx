import { useFonts } from "expo-font";
import { vars } from "nativewind";
import type { PropsWithChildren } from "react";
import {
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type TextInputProps,
  type TextProps,
} from "react-native";
import Svg, { Path } from "react-native-svg";

export const palette = {
  olive: "#545632",
  cream: "#F8F5EE",
  ink: "#22241D",
  taupe: "#82796A",
  line: "#E1DCD2",
  white: "#FFFFFF",
} as const;

export const colors = { ...palette, surface: "#F0E9DF", muted: "#62594C" };
export const theme = vars(colors);
const fonts = {
  AurelItalic: require("@expo-google-fonts/cormorant-garamond/500Medium_Italic/CormorantGaramond_500Medium_Italic.ttf"),
  AurelSerif: require("@expo-google-fonts/cormorant-garamond/600SemiBold/CormorantGaramond_600SemiBold.ttf"),
  AurelSans: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
  AurelBold: require("@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf"),
};

export function AurelTheme({ children }: PropsWithChildren) {
  const [loaded, error] = useFonts(fonts);
  return (
    <View style={theme} className="flex-1 bg-cream">
      {(loaded || error) && children}
    </View>
  );
}

const typeClasses = {
  title: "font-display text-[28px] leading-[34px]",
  subtitle: "font-display text-[20px] leading-[26px]",
  body: "font-body text-[15px] leading-[20px]",
  small: "font-body text-[13px] leading-[17px]",
  section: "font-strong text-[17px] leading-[23px]",
};
export function Typography({
  variant = "body",
  className = "",
  ...props
}: TextProps & { variant?: keyof typeof typeClasses }) {
  return (
    <Text
      className={typeClasses[variant] + " text-ink " + className}
      {...props}
    />
  );
}

export function SectionHeading({ children }: PropsWithChildren) {
  return (
    <View className="flex-row items-center gap-3">
      <Typography accessibilityRole="header" variant="section">
        {children}
      </Typography>
      <View className="flex-1 h-px bg-taupe" />
    </View>
  );
}

export function ColorSwatch({ name }: { name: keyof typeof palette }) {
  const light = name === "ink" || name === "olive" || name === "taupe";
  return (
    <View
      style={{ backgroundColor: palette[name] }}
      className={
        "flex-1 justify-end p-3 xl:p-6 rounded-2xl min-h-[84px] xl:min-h-[126px] " +
        (name === "white" || name === "cream" ? "border border-line" : "")
      }
    >
      <Text
        className={
          "capitalize font-body text-[17px] xl:text-[24px] " +
          (light ? "text-white" : "text-ink")
        }
      >
        {name}
      </Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        className={
          "font-body text-[13px] xl:text-[20px] " +
          (light ? "text-white" : "text-ink")
        }
      >
        {palette[name]}
      </Text>
    </View>
  );
}

// All strokes share a 24-unit grid and inherit the requested color.
const paths = {
  mail: "M2 5H22V19H2ZM2 5L12 12L22 5",
  lock: "M4 10h16v12H4zM7 10V7a5 5 0 0 1 10 0v3M12 15v3",
  eye: "M1 12Q12 -3 23 12Q12 27 1 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  hidden: "M2 2l20 20M2 12q3-5 5-5M10 5q7-2 13 7l-3 4M4 15q5 6 12 3",
  home: "M3 10 12 2l9 8v12h-8v-5h-2v5H3Z",
  hanger:
    "M9.5 6a2.5 2.5 0 1 1 3.6 2.25Q12 8.8 12 11L2 17q-2 2 1 3h18q3-1 1-3l-10-6",
  scan: "M2 7V5q0-3 3-3h2m10 0h2q3 0 3 3v2m0 10v2q0 3-3 3h-2M7 22H5q-3 0-3-3v-2M7.5 12a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0",
  sparkle: "M12 1Q14 10 23 12 14 14 12 23 10 14 1 12 10 10 12 1Z",
  bookmark: "M5 2h14v20l-7-5-7 5Z",
  user: "M7 7a5 5 0 1 0 10 0A5 5 0 1 0 7 7M2 21q0-6 10-6t10 6q0 1-2 1H4q-2 0-2-1Z",
  heart:
    "M12 22C9 19 1 13 1 8a5.7 5.7 0 0 1 11-2A5.7 5.7 0 0 1 23 8c0 5-8 11-11 14Z",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6",
  filters:
    "M2 5h8m5 0h7M2 12h20M2 19h8m5 0h7M10 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m0 14a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
  plus: "M12 3v18M3 12h18",
  share:
    "M7 9H5q-2 0-2 2v10q0 2 2 2h14q2 0 2-2V11q0-2-2-2h-2M12 13V1M8 5l4-4 4 4",
  more: "M3 12h.01M12 12h.01M21 12h.01",
  calendar:
    "M4 4h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M7 2v4M17 2v4",
  arrow: "M2 12h19m-7-7 7 7-7 7",
  chevron: "M8 4l8 8-8 8",
  back: "M16 4l-8 8 8 8",
  check: "M3 12l6 6L21 5",
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 24,
  color = colors.ink,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={name === "more" ? 4 : name === "check" ? 2.6 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

type Action = { label: string; onPress: () => void };
export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  icon,
}: Action & {
  variant?: "primary" | "outline";
  disabled?: boolean;
  icon?: IconName;
}) {
  const primary = variant === "primary";
  const color = disabled ? colors.muted : primary ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={
        "min-h-[48px] flex-row items-center justify-center rounded-[14px] gap-3 px-4 py-2 active:opacity-75 " +
        (disabled
          ? "bg-line"
          : primary
            ? "bg-olive"
            : "border border-olive bg-cream")
      }
    >
      <Text
        style={{ color, flexShrink: 1, textAlign: "center" }}
        className="font-strong text-[18px]"
      >
        {label}
      </Text>
      {icon && <Icon name={icon} size={21} color={color} />}
    </Pressable>
  );
}

type Selection<T extends string> = { value: T; onChange: (value: T) => void };
export function SelectionTabs<T extends string>({
  options,
  value,
  onChange,
}: Selection<T> & { options: readonly T[] }) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-2">
      {options.map((option) => {
        const active = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            hitSlop={3}
            onPress={() => onChange(option)}
            className={
              "grow items-center justify-center rounded-full border min-h-[38px] px-2 " +
              (active ? "bg-olive border-olive" : "bg-surface border-line")
            }
          >
            <Text
              className={
                "font-body text-[15px] " + (active ? "text-white" : "text-ink")
              }
            >
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SearchField({ className = "", ...props }: TextInputProps) {
  return (
    <View className="flex-row items-center gap-3 bg-surface rounded-[14px] border border-line px-4">
      <Icon name="search" size={22} />
      <TextInput
        accessibilityRole="search"
        placeholder="Search closet"
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        autoCapitalize="none"
        className={
          "flex-1 min-h-[42px] py-1 font-body text-[16px] text-ink " + className
        }
        {...props}
      />
    </View>
  );
}

export type Tab<T extends string> = { label: T; icon: IconName };
export function FloatingTabBar<T extends string>({
  tabs,
  value,
  onChange,
}: Selection<T> & { tabs: readonly Tab<T>[] }) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row rounded-[22px] border border-line bg-cream shadow-sm"
    >
      {tabs.map(({ label, icon }) => {
        const active = value === label;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(label)}
            className="flex-1 items-center justify-center gap-1 min-h-[76px] py-3"
          >
            <Icon
              name={icon}
              color={active ? colors.olive : colors.ink}
              size={26}
            />
            <Text
              className={
                active
                  ? "font-strong text-olive text-[14px]"
                  : "font-body text-ink text-[14px]"
              }
            >
              {label}
            </Text>
            {active && (
              <View className="absolute bottom-0 w-2/3 h-[6px] rounded-t-full bg-olive" />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// Accept standalone images or a viewport into the supplied 1536 × 1024 board.
export type Region = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
];
export type Photo =
  ImageSourcePropType | { region: Region; maskHeart?: boolean };
const board = require("../assets/images/aurel.png");
const percent = (ratio: number): `${number}%` => `${100 * ratio}%`;
export function Artwork({ photo }: { photo: Photo }) {
  if (typeof photo !== "object" || !("region" in photo))
    return (
      <Image source={photo} resizeMode="cover" className="w-full h-full" />
    );
  const [x, y, w, h] = photo.region;
  return (
    <View className="w-full h-full overflow-hidden">
      <Image
        accessible={false}
        source={board}
        resizeMode="stretch"
        style={{
          position: "absolute",
          width: percent(1536 / w),
          height: percent(1024 / h),
          left: percent(-x / w),
          top: percent(-y / h),
        }}
      />
      {photo.maskHeart && (
        <View
          className="absolute right-0 top-0 bg-surface rounded-bl-lg"
          style={{ width: "24%", height: percent(36 / h) }}
        />
      )}
    </View>
  );
}

export function FabricSwatch({
  photo,
  label,
  selected,
  onPress,
}: Action & { photo: Photo; selected: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="flex-1 items-center gap-1"
    >
      <View
        className={
          "aspect-square w-full max-w-[90px] rounded-full border-2 p-[2px] " +
          (selected ? "border-olive" : "border-transparent")
        }
      >
        <View className="rounded-full overflow-hidden flex-1 items-center justify-center">
          <Artwork photo={photo} />
          {selected && (
            <View className="absolute">
              <Icon name="check" color={colors.white} size={32} />
            </View>
          )}
        </View>
      </View>
      <Text className="text-center text-ink font-body text-[13px]">
        {label}
      </Text>
    </Pressable>
  );
}

export type Garment = {
  id: string;
  name: string;
  photo: Photo;
  caption?: string;
};
export type GarmentActions = {
  favorites: readonly string[];
  onFavorite: (item: Garment) => void;
  onOpen: (item: Garment) => void;
};
type ItemProps = GarmentActions & { item: Garment };
export function FavoriteButton({
  label,
  selected,
  onPress,
}: Action & { selected: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Favorite " + label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className="w-[44px] h-[44px] items-center justify-center"
    >
      <Icon
        name="heart"
        size={22}
        filled={selected}
        color={selected ? colors.olive : colors.ink}
      />
    </Pressable>
  );
}

export function GarmentCard({
  item,
  favorites,
  onOpen,
  onFavorite,
  compact = false,
}: ItemProps & { compact?: boolean }) {
  return (
    <View className="bg-surface rounded-[14px] overflow-hidden flex-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.name}
        onPress={() => onOpen(item)}
        className="active:opacity-75"
      >
        <View style={{ aspectRatio: compact ? 1.14 : 0.695 }}>
          <Artwork photo={item.photo} />
        </View>
        <View
          className={
            compact
              ? "px-3 pb-2 pt-1"
              : "px-3 pb-4 pt-1 min-h-[44px] justify-center"
          }
        >
          <Text className="font-body text-ink text-[15px]">{item.name}</Text>
          {item.caption && (
            <Typography variant="small">{item.caption}</Typography>
          )}
        </View>
      </Pressable>
      <View className="absolute top-0 right-0">
        <FavoriteButton
          label={item.name}
          selected={favorites.includes(item.id)}
          onPress={() => onFavorite(item)}
        />
      </View>
    </View>
  );
}

export function ListRow({ item, favorites, onFavorite, onOpen }: ItemProps) {
  return (
    <View className="flex-row items-center border border-line rounded-[14px] px-3 gap-2">
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpen(item)}
        className="min-h-[44px] flex-1 flex-row items-center gap-4"
      >
        <View className="w-[48px] h-[34px] rounded-lg overflow-hidden">
          <Artwork photo={item.photo} />
        </View>
        <Typography>{item.name}</Typography>
      </Pressable>
      <FavoriteButton
        label={item.name}
        selected={favorites.includes(item.id)}
        onPress={() => onFavorite(item)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"View " + item.name}
        hitSlop={8}
        onPress={() => onOpen(item)}
      >
        <Icon name="chevron" size={20} />
      </Pressable>
    </View>
  );
}

export function ProductGrid({
  items,
  columns = 3,
  compact = false,
  ...actions
}: GarmentActions & {
  items: readonly Garment[];
  columns?: 2 | 3;
  compact?: boolean;
}) {
  if (!items.length) return <Typography>No pieces found</Typography>;
  return (
    <View className="gap-4">
      {Array.from({ length: Math.ceil(items.length / columns) }, (_, row) => (
        <View key={row} className="flex-row gap-3">
          {Array.from({ length: columns }, (_, column) => {
            const item = items[row * columns + column];
            return item ? (
              <GarmentCard
                {...actions}
                key={item.id}
                item={item}
                compact={compact}
              />
            ) : (
              <View key={column} className="flex-1" />
            );
          })}
        </View>
      ))}
    </View>
  );
}
