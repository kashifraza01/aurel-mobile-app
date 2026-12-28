import { isRunningInExpoGo } from "expo";
import { Image } from "expo-image";
import { useColors } from "@/appearance";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { AuthError, emailAuth, google, requestReset } from "./auth";
import { Button, Icon } from "./design-system";
import { Frame, useFrame, usePreferences } from "./onboarding";

function Field({
  label,
  ...props
}: TextInputProps & { label: "Name" | "Email" | "Password" }) {
  const colors = useColors();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const password = label === "Password";
  return (
    <View
      className="flex-row items-center rounded-[9px] border px-4 gap-4"
      style={{ borderColor: focused ? colors.olive : "#B9AA99", minHeight: 56 }}
    >
      <Icon
        size={22}
        name={password ? "lock" : label === "Name" ? "user" : "mail"}
      />
      <View className="flex-1 py-1">
        {!!props.value && (
          <Text className="font-body text-muted text-[12px]">{label}</Text>
        )}
        <TextInput
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor={colors.muted}
          className="font-body text-ink text-[17px] p-0"
          style={{ minHeight: props.value ? 25 : 44 }}
          secureTextEntry={password && !visible}
          autoCapitalize={label === "Name" ? "words" : "none"}
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
      </View>
      {password && (
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          onPress={() => setVisible((v) => !v)}
        >
          <Icon name={visible ? "hidden" : "eye"} size={22} />
        </Pressable>
      )}
    </View>
  );
}

export const policies = {
  "Terms of Service":
    "Use your own account and keep your password private. Use AUREL for your personal wardrobe. Only submit information you have permission to share.",
  "Privacy Policy":
    "CloudHike manages sign-in, account details and wardrobe preferences. Google shares your identity when you use Google sign-in. For AI imports, CloudHike sends your selected photo and generated views to Google Gemini, and cropped images to Cloudflare. Google may use these images to improve its products. We store the resulting product images, manual uploads and item details in your private closet. For Virtual Try-On, Gemini checks photo framing and plans combinations. Cloudflare generates looks from your photo and garment references. CloudHike stores your confirmed photo and generated looks privately, including looks you remove from favorites. A profile photo is stored separately from try-on images. Mobile sessions use secure device storage.",
};
export function Account({ register }: { register: boolean }) {
  const colors = useColors();
  const { top, bottom, height, width } = useFrame();
  const { login } = usePreferences();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [policy, setPolicy] = useState<keyof typeof policies | null>(null);
  const [reset, setReset] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hero = !register && !reset;
  const title = register
    ? "Create your account."
    : reset
      ? "Reset password."
      : "Welcome back.";
  const action = register
    ? "Create account"
    : reset
      ? "Send reset link"
      : "Log in";
  function back() {
    if (reset) {
      setReset(false);
      setSent(false);
      setError("");
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }
  const submitting = useRef(false);
  async function submit(social = false) {
    if (submitting.current) return;
    setError("");
    const address = email.trim();
    if (!social) {
      if (register && !name.trim()) return setError("Enter your name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
        return setError("Enter a valid email address.");
      if (!reset && password.length < 8)
        return setError("Enter a password with at least eight characters.");
    }
    if (register && !agree)
      return setError(
        "Please accept the terms and privacy policy to continue.",
      );
    submitting.current = true;
    setBusy(true);
    try {
      if (reset) {
        await requestReset(address);
        setSent(true);
        return;
      }
      const token = social
        ? await google()
        : await emailAuth(register ? "sign-up/email" : "sign-in/email", {
            email: address,
            password,
            ...(register ? { name: name.trim() } : {}),
          });
      if (token) await login(token);
    } catch (e) {
      setError(
        e instanceof AuthError
          ? e.message
          : "Couldn’t complete sign-in. Please try again.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <Frame>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom }}
      >
        {hero && (
          <Image
            source={require("../assets/onboarding/rail.png")}
            style={{
              width: "100%",
              height: Math.min(width * 0.59, height * 0.27),
            }}
          />
        )}
        <View
          style={{
            paddingTop: hero ? 18 : top + 8,
            marginTop: hero ? -12 : 0,
            borderTopLeftRadius: hero ? 28 : 0,
            borderTopRightRadius: hero ? 28 : 0,
          }}
          className="bg-cream px-6 flex-1"
        >
          <View className="items-center justify-center min-h-[44px]">
            {!hero && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={back}
                className="absolute left-0 h-11 w-11 justify-center"
              >
                <Icon name="back" />
              </Pressable>
            )}
            <Text
              className="font-display text-center text-ink"
              style={{
                fontSize: hero ? 28 : 25,
                letterSpacing: 12,
                paddingLeft: 12,
              }}
            >
              AUREL
            </Text>
          </View>
          <Text
            accessibilityRole="header"
            className="text-center text-ink"
            style={{
              marginTop: hero ? 8 : 22,
              fontFamily: "AurelItalic",
              letterSpacing: -1.6,
              fontSize: width * (register ? 0.104 : 0.116),
            }}
          >
            {title}
          </Text>
          <Text
            className="text-center font-body text-[16px] text-ink mt-1"
            style={{ marginBottom: register ? 32 : 24 }}
          >
            {register
              ? "Build your smart wardrobe with AUREL."
              : reset
                ? "Enter your email to receive a reset link."
                : "Log in to your AUREL account."}
          </Text>
          <View style={{ gap: register ? 18 : 14 }}>
            {register && (
              <Field
                label="Name"
                value={name}
                onChangeText={setName}
                autoComplete="name"
                maxLength={100}
              />
            )}
            <Field
              label="Email"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setSent(false);
              }}
              keyboardType="email-address"
              autoComplete="email"
              maxLength={254}
            />
            {!reset && (
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                autoComplete={register ? "new-password" : "current-password"}
                onSubmitEditing={() => submit()}
              />
            )}
          </View>
          {hero && (
            <Pressable
              accessibilityRole="link"
              className="self-end justify-center min-h-[44px]"
              onPress={() => {
                setReset(true);
                setError("");
                setPassword("");
              }}
            >
              <Text className="font-body text-ink underline text-[15px]">
                Forgot password?
              </Text>
            </Pressable>
          )}
          {register && (
            <>
              <Text className="font-body text-muted mt-1">
                Minimum eight characters.
              </Text>
              <View className="flex-row items-center my-5">
                <Pressable
                  accessibilityLabel="Agree to Terms of Service and Privacy Policy"
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agree }}
                  onPress={() => setAgree(!agree)}
                  className="w-9 h-11 justify-center"
                >
                  <View
                    className="rounded-[4px] border border-olive w-[21px] h-[21px] items-center justify-center"
                    style={{
                      backgroundColor: agree ? colors.olive : "transparent",
                    }}
                  >
                    {agree && (
                      <Icon name="check" color={colors.white} size={16} />
                    )}
                  </View>
                </Pressable>
                <Text className="font-body text-ink flex-1 text-[14px]">
                  I agree to the{" "}
                  <Text
                    accessibilityRole="link"
                    className="underline"
                    onPress={() => setPolicy("Terms of Service")}
                  >
                    Terms of Service
                  </Text>{" "}
                  and{" "}
                  <Text
                    accessibilityRole="link"
                    className="underline"
                    onPress={() => setPolicy("Privacy Policy")}
                  >
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>
            </>
          )}
          {!!error && (
            <Text
              accessibilityRole="alert"
              className="font-body mt-3 text-danger"
            >
              {error}
            </Text>
          )}
          {sent && (
            <Text
              accessibilityRole="alert"
              className="font-body text-olive mt-4"
            >
              If there’s an account for that address, check your inbox for a
              reset link.
            </Text>
          )}
          <View className="mt-3">
            <Button
              disabled={busy || sent}
              label={busy ? "Please wait…" : action}
              onPress={() => submit()}
            />
          </View>
          {!reset && isRunningInExpoGo() && (
            <Text className="font-body text-muted text-center mt-4">
              Use email in Expo Go. Google sign-in is available in the installed
              AUREL app.
            </Text>
          )}
          {!reset && !isRunningInExpoGo() && (
            <>
              <View className="flex-row items-center gap-4 my-6">
                <View className="flex-1 h-px bg-[#B9AA99]" />
                <Text className="font-body text-ink">Or continue with</Text>
                <View className="flex-1 h-px bg-[#B9AA99]" />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
                disabled={busy}
                onPress={() => submit(true)}
                className="border border-[#B9AA99] rounded-[9px] min-h-[51px] flex-row gap-4 justify-center items-center active:opacity-60"
              >
                <Text className="font-strong text-ink text-[25px]">G</Text>
                <Text className="font-body text-ink text-[17px]">
                  Continue with Google
                </Text>
              </Pressable>
            </>
          )}
          <View className="flex-1 min-h-[24px]" />
          <Pressable
            accessibilityRole="link"
            disabled={busy}
            onPress={() =>
              reset ? back() : router.replace(register ? "/login" : "/register")
            }
            className="justify-center min-h-[44px]"
          >
            <Text className="font-body text-center text-[16px] text-ink">
              {register
                ? "Already have an account?  "
                : reset
                  ? ""
                  : "New to AUREL?  "}
              <Text className="font-strong text-olive underline">
                {register || reset ? "Log in" : "Create an account"}
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      <Modal
        visible={!!policy}
        transparent
        animationType="fade"
        onRequestClose={() => setPolicy(null)}
      >
        <View className="flex-1 justify-center items-center bg-black/40 px-6">
          <View className="bg-cream p-6 max-w-[440px] rounded-2xl gap-5">
            <Text className="font-display text-ink text-[29px]">{policy}</Text>
            <Text className="font-body text-ink text-[16px] leading-6">
              {policy && policies[policy]}
            </Text>
            <Button label="Close" onPress={() => setPolicy(null)} />
          </View>
        </View>
      </Modal>
    </Frame>
  );
}
