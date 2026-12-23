import { Text, View } from "react-native";
import { Button, SectionHeading, Typography } from "@/design-system";
import { usePreferences } from "@/onboarding";
import { WardrobeScreen } from "@/wardrobe-screen";

export default function Profile() {
  const { choices, user, logout, edit } = usePreferences();
  const groups = [
    ["Style", choices.styles],
    ["Color palette", choices.palette],
    ["Occasions", choices.occasions],
  ] as const;
  return (
    <WardrobeScreen title="My profile">
      <View>
        <Text className="font-display text-ink text-[28px]">{user?.name}</Text>
        {user?.name !== user?.email && <Typography>{user?.email}</Typography>}
      </View>
      {groups.map(([title, values]) => (
        <View key={title} className="gap-2">
          <SectionHeading>{title}</SectionHeading>
          <Typography>{values.join(" · ") || "No preferences yet"}</Typography>
        </View>
      ))}
      <Button label="Edit preferences" onPress={edit} />
      <Button label="Log out" variant="outline" onPress={logout} />
    </WardrobeScreen>
  );
}
