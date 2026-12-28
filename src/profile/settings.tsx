import { modes, useAppearance, themed, useColors } from "@/appearance";

import { useState } from "react";
import { Image } from "expo-image";
import {
  Text,
  View,
  Pressable,
  Switch,
  TextInput,
  StyleSheet,
  Linking,
  Share,
  Platform,
} from "react-native";
import {
  Bell,
  ChevronRight,
  LockKeyhole,
  Camera,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  CircleHelp,
  MessageSquare,
  ScrollText,
  LogOut,
  Trash2,
  type LucideIcon,
} from "lucide-react-native";

import { usePreferences } from "@/onboarding";
import { requestReset, type Settings } from "@/auth";
import { request } from "@/closet-api";
import { policies } from "@/account";
import { useTryStyles, Button } from "@/try-on/views";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Panel =
  | "Settings"
  | "Account & security"
  | "Privacy & data"
  | "Help center"
  | "Terms & privacy"
  | "Delete account"
  | "Send feedback";
export function Row({
  title,
  icon: Icon,
  press,
  danger = false,
}: {
  title: string;
  icon: LucideIcon;
  press: () => void;
  danger?: boolean;
}) {
  const s = useTryStyles();
  const styles = useSettingsStyles();
  const c = useColors();
  const color = danger ? c.danger : c.ink;
  return (
    <Pressable accessibilityRole="button" onPress={press} style={styles.row}>
      <Icon size={21} color={color} strokeWidth={1.6} />
      <Text style={[s.copy, { flex: 1, color, fontSize: 16 }]}>{title}</Text>
      <ChevronRight size={19} color={color} strokeWidth={1.6} />
    </Pressable>
  );
}
export function AccountSettings({
  page,
  open,
  settings,
  busy,
  commit,
}: {
  page: string;
  open: (page: Panel) => void;
  settings: Settings;
  busy: boolean;
  commit: (fn: () => Promise<void>) => void;
}) {
  const s = useTryStyles();
  const styles = useSettingsStyles();
  const c = useColors();
  const { user, token, choices, save, logout } = usePreferences();
  const appearance = useAppearance();
  const [confirm, setConfirm] = useState("");
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState("");
  if (!user || !token) return null;
  function toggle(
    key: "notifications" | "autoSave" | "showPhoto",
    title: string,
    Icon: LucideIcon,
  ) {
    return (
      <View style={styles.row}>
        <Icon color={c.ink} size={21} strokeWidth={1.6} />
        <Text style={[s.copy, { flex: 1 }]}>{title}</Text>
        <Switch
          accessibilityLabel={title}
          trackColor={{ true: c.olive, false: c.taupe }}
          thumbColor={c.white}
          value={settings[key]}
          disabled={busy}
          onValueChange={(value) =>
            commit(() =>
              save(choices, { settings: { ...settings, [key]: value } }),
            )
          }
        />
      </View>
    );
  }
  const link = (title: Panel, icon: LucideIcon) => (
    <Row title={title} icon={icon} press={() => open(title)} />
  );
  switch (page) {
    case "Settings":
      return (
        <>
          <View>
            <Text style={s.label}>ACCOUNT</Text>
            {link("Account & security", LockKeyhole)}
            <Row
              title="Photo permissions"
              icon={Camera}
              press={() =>
                commit(async () => {
                  if (Platform.OS === "web")
                    throw Error(
                      "Manage camera access in your browser’s site settings.",
                    );
                  await Linking.openSettings();
                })
              }
            />
          </View>
          <View>
            <Text style={s.label}>PRIVACY</Text>
            {link("Privacy & data", ShieldCheck)}
          </View>
          <View>
            <Text style={s.label}>PREFERENCES</Text>
            {toggle("notifications", "Notifications", Bell)}
            {toggle("autoSave", "Save try-ons automatically", Sparkles)}
            <View style={styles.row}>
              <Sun color={c.ink} size={21} strokeWidth={1.6} />
              <Text style={[s.copy, { flex: 1 }]}>Appearance</Text>
            </View>
            <View style={s.row}>
              {modes.map((mode) => (
                <Pressable
                  key={mode}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: appearance.mode === mode }}
                  onPress={() => appearance.change(mode)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 10,
                    backgroundColor:
                      appearance.mode === mode ? c.olive : c.surface,
                  }}
                >
                  <Text
                    style={[
                      s.copy,
                      { color: appearance.mode === mode ? c.cream : c.ink },
                    ]}
                  >
                    {mode}
                  </Text>
                </Pressable>
              ))}
            </View>
            {appearance.failed && (
              <Text style={s.copy}>
                Couldn’t save appearance on this device.
              </Text>
            )}
            <Text
              style={[s.copy, { fontSize: 13, color: c.muted, marginTop: 8 }]}
            >
              We save your notification preference. Push alerts are currently
              off. All generated looks stay in history. Auto-save adds new looks
              to Saved.
            </Text>
          </View>
          <View>
            <Text style={s.label}>SUPPORT</Text>
            {link("Help center", CircleHelp)}
            {link("Send feedback", MessageSquare)}
          </View>
          <View>
            <Text style={s.label}>LEGAL</Text>
            {link("Terms & privacy", ScrollText)}
          </View>
          <View>
            <Row
              icon={LogOut}
              title="Sign out"
              danger
              press={() => {
                if (!busy) void logout();
              }}
            />
            <Row
              icon={Trash2}
              title="Delete account"
              danger
              press={() => open("Delete account")}
            />
          </View>
        </>
      );
    case "Account & security":
      return (
        <>
          <Text style={styles.heading}>{user.name}</Text>
          <Text selectable style={s.copy}>
            {user.email}
          </Text>
          <Text style={s.copy}>
            For email sign-in, request a password reset link. If you use Google,
            manage your password in your Google account.
          </Text>
          <Button
            label="Email password reset link"
            disabled={busy}
            press={() =>
              commit(async () => {
                await requestReset(user.email);
                setNotice("Check your inbox for the reset link.");
              })
            }
          />
          <Text style={s.copy}>{notice}</Text>
        </>
      );
    case "Privacy & data":
      return (
        <>
          {toggle("showPhoto", "Show my avatar on Profile", UserRound)}
          <Text style={s.copy}>{policies["Privacy Policy"]}</Text>
          <Text style={s.copy}>
            Style Me sends item names, colors and categories to Gemini. Your
            saved pieces and try-on selections are stored on this device for
            this account. Clearing cached images keeps your wardrobe and history
            intact.
          </Text>
          <Button
            outline
            label="Clear cached images"
            disabled={busy}
            press={() =>
              commit(async () => {
                await Promise.all([
                  Image.clearMemoryCache(),
                  Image.clearDiskCache(),
                ]);
                setNotice("Image cache cleared.");
              })
            }
          />
          <Text style={s.copy}>{notice}</Text>
        </>
      );
    case "Terms & privacy":
      return (
        <>
          {Object.entries(policies).map(([title, body]) => (
            <View key={title}>
              <Text style={styles.heading}>{title}</Text>
              <Text style={s.copy}>{body}</Text>
            </View>
          ))}
        </>
      );
    case "Help center":
      return (
        <>
          <Text style={styles.heading}>Building your closet</Text>
          <Text style={s.copy}>
            Add pieces in Closet and tap a heart to keep a favorite. Style Me
            needs at least two pieces.
          </Text>
          <Text style={styles.heading}>Creating a look</Text>
          <Text style={s.copy}>
            Choose an occasion and vibe, then select one or two outfits. Use a
            well-lit photo showing your head and feet. Open TryOn to check
            progress or retry an incomplete look.
          </Text>
          {link("Send feedback", MessageSquare)}
        </>
      );
    case "Send feedback":
      return (
        <>
          <Text style={s.copy}>
            Write your feedback, then choose where to send it using your
            device’s share menu.
          </Text>
          <TextInput
            multiline
            placeholder="Your feedback"
            placeholderTextColor={c.muted}
            value={feedback}
            onChangeText={setFeedback}
            style={[styles.input, { minHeight: 130, textAlignVertical: "top" }]}
          />
          <Button
            label="Share feedback"
            disabled={!feedback.trim()}
            press={() =>
              commit(async () => {
                await Share.share({ message: "AUREL feedback\n" + feedback });
              })
            }
          />
        </>
      );
    case "Delete account":
      return (
        <>
          <Text style={styles.danger}>
            This permanently deletes your sign-in, preferences, closet, photos
            and generated looks. This cannot be undone.
          </Text>
          <Text style={s.copy}>Type {user.email} to confirm.</Text>
          <TextInput
            accessibilityLabel="Confirm email"
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            value={confirm}
            onChangeText={setConfirm}
          />
          <Button
            label="Permanently delete account"
            disabled={busy || confirm !== user.email}
            style={
              confirm === user.email ? { backgroundColor: c.danger } : undefined
            }
            press={() =>
              commit(async () => {
                await request(
                  "/account/delete",
                  token,
                  new AbortController().signal,
                  { confirmEmail: confirm },
                );
                await AsyncStorage.removeItem(
                  "aurel.closet." + user.email,
                ).finally(logout);
              })
            }
          />
        </>
      );
    default:
      return null;
  }
}
export const useSettingsStyles = themed((c) =>
  StyleSheet.create({
    heading: { fontFamily: "AurelSerif", fontSize: 25, color: c.ink },
    label: {
      fontFamily: "AurelBold",
      fontSize: 14,
      color: c.ink,
      marginTop: 5,
    },
    input: {
      fontFamily: "AurelSans",
      fontSize: 16,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: "#BAAE9F",
      color: c.ink,
      paddingHorizontal: 12,
      paddingVertical: 10,
      minHeight: 44,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      minHeight: 49,
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 5,
    },
    card: { backgroundColor: c.surface, borderRadius: 10, overflow: "hidden" },
    danger: {
      color: c.danger,
      fontFamily: "AurelSans",
      fontSize: 16,
      lineHeight: 23,
    },
  }),
);
