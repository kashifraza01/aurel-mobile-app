import { Image } from "expo-image";
import { useColors } from "@/appearance";
import { randomUUID } from "expo-crypto";
import * as Picker from "expo-image-picker";
import { Wardrobe } from "@/wardrobe/wardrobe";
import { ZoomTarget } from "@/image-zoom";
import { useCloset } from "@/use-closet";
import { router, useLocalSearchParams } from "expo-router";
import { LockKeyhole } from "lucide-react-native";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button } from "@/design-system";
import { Frame, useFrame, usePreferences } from "@/onboarding";
import { Expired } from "@/auth";
import {
  ImportError,
  makeItems,
  inventory,
  prepare,
  type Detection,
  saveItems,
  type Upload,
  type Details,
} from "@/closet-api";

type Selection = { photo: Picker.ImagePickerAsset; id: string };
const empty = { name: "", category: "", color: "" };

export default function Home() {
  const colors = useColors();
  const { token, logout, refreshCloset } = usePreferences();
  const { items, loading, error: loadError, refresh } = useCloset();
  const { add: showImporter } = useLocalSearchParams<{ add?: string }>();
  const { top, width, available } = useFrame();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [manual, setManual] = useState(false);
  const [details, setDetails] = useState<Details>(empty);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const busy = !!status;
  const controller = useRef<AbortController | null>(null);
  const pending = useRef<{
    photo: string;
    products: {
      id: string;
      target?: Detection;
      uploads?: Upload[];
      saved: boolean;
    }[];
  } | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => () => controller.current?.abort(), []);
  function reset() {
    pending.current = null;
    if (showImporter) router.setParams({ add: undefined });
    setSelection(null);
    setManual(false);
    setDetails(empty);
    setError("");
    setBlocked(false);
    setNotice("");
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const picking = useRef(false);
  async function pick(asManual = false, full = false) {
    if (busy || picking.current) return;
    picking.current = true;
    setStatus("Opening photos…");
    setError("");
    setBlocked(false);
    setNotice("");
    try {
      if (full) {
        const permission = await Picker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setBlocked(!permission.canAskAgain);
          throw new ImportError(
            "Library access is off. Choose a single photo instead, or change your settings.",
          );
        }
      }
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        quality: 1,
      });
      if (result.canceled) return;
      reset();
      setManual(asManual);
      setSelection({ photo: result.assets[0], id: randomUUID() });
    } catch (e) {
      setError(
        e instanceof ImportError
          ? e.message
          : "Couldn’t open your photos. Please try again.",
      );
    } finally {
      picking.current = false;
      setStatus("");
    }
  }
  async function add() {
    if (!selection || !token || controller.current) return;
    if (manual && Object.values(details).some((v) => !v.trim())) {
      setError("Enter the item name, category and color.");
      return;
    }
    const task = new AbortController();
    controller.current = task;
    setStatus("Preparing your photo…");
    setError("");
    try {
      if (!pending.current) {
        const photo = await prepare(selection.photo);
        if (task.signal.aborted) return;
        setStatus(
          manual ? "Preparing item…" : "Identifying clothes and accessories…",
        );
        const targets = manual
          ? [undefined]
          : await inventory(token, task.signal, photo);
        pending.current = {
          photo,
          products: targets.map((target, index) => ({
            id: index === 0 ? selection.id : randomUUID(),
            target,
            saved: false,
          })),
        };
      }
      const { photo, products } = pending.current;
      const count = products.length;
      const missed: string[] = [];
      for (const [index, product] of products.entries()) {
        if (task.signal.aborted) return;
        if (product.saved) continue;
        const progress = (message: string) =>
          setStatus(
            (manual
              ? ""
              : index +
                1 +
                " of " +
                count +
                " · " +
                product.target?.name +
                "\n") + message,
          );
        try {
          progress("Creating front and side views…");
          product.uploads ??= await makeItems(
            token,
            task.signal,
            photo,
            manual ? details : null,
            product.target,
            progress,
          );
          if (task.signal.aborted) return;
          progress("Saving to your closet…");
          await saveItems(
            token,
            task.signal,
            product.id,
            product.uploads,
            manual,
            selection.id,
          );
          if (task.signal.aborted) return;
          product.saved = true;
          product.uploads = undefined;
          refreshCloset();
        } catch (e) {
          if (e instanceof ImportError && e.retryItem && product.target) {
            missed.push(product.target.name);
            continue;
          }
          throw e;
        }
      }
      if (task.signal.aborted) return;
      if (missed.length)
        throw new ImportError(
          "Couldn’t separate both views for " +
            missed.join(", ") +
            ". Try again or add manually.",
        );
      reset();
      setNotice(
        count === 1
          ? "1 item added to your closet."
          : count + " items added to your closet.",
      );
    } catch (e) {
      if (task.signal.aborted) return;
      if (e instanceof Expired) {
        await logout();
        return;
      }
      const saved =
        pending.current?.products.filter((p) => p.saved).length ?? 0;
      setError(
        (saved
          ? saved + " saved. Retry continues with the remaining items. "
          : "") +
          (e instanceof ImportError
            ? e.message
            : "Couldn’t prepare the photo. Try another image."),
      );
    } finally {
      controller.current = null;
      if (!task.signal.aborted) setStatus("");
    }
  }
  if (!selection && !showImporter) {
    if (items.length > 0)
      return (
        <Wardrobe
          items={items}
          onAdd={() => pick()}
          onManual={() => pick(true)}
          refresh={refresh}
          busy={busy}
          message={
            error || (loadError ? "Couldn’t refresh your wardrobe." : notice)
          }
          onDismiss={() => {
            setNotice("");
            setError("");
            if (loadError) refresh();
          }}
        />
      );
    if (loading || loadError)
      return (
        <Frame>
          <View className="flex-1 items-center justify-center gap-4 px-6">
            {loading ? (
              <ActivityIndicator color={colors.olive} />
            ) : (
              <>
                <Text className="font-body text-ink text-center">
                  Couldn’t open your wardrobe.
                </Text>
                <Button label="Try again" onPress={refresh} />
              </>
            )}
          </View>
        </Frame>
      );
  }
  const preview = !!selection;
  const compact = available < 720;
  const size = Math.min(width * 0.113, compact ? 38 : 46);
  return (
    <Frame>
      <ScrollView
        ref={scroll}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: top + 8,
          paddingBottom: 18,
          paddingHorizontal: 24,
          gap: compact ? 9 : 13,
        }}
      >
        <Text
          className="font-display text-ink text-center text-[23px]"
          style={{ letterSpacing: 10, paddingLeft: 10 }}
        >
          AUREL
        </Text>
        <Text
          accessibilityRole="header"
          className="font-display text-ink text-center"
          style={{
            fontSize: size,
            lineHeight: size * 1.03,
            letterSpacing: -1.3,
          }}
        >
          {preview
            ? manual
              ? "Add an item"
              : "Outfit preview"
            : "Build your closet\nfrom photos"}
        </Text>
        {selection ? (
          <View
            className="w-full bg-surface rounded-xl overflow-hidden"
            style={{
              height: Math.max(
                190,
                Math.min(410, available * (manual ? 0.29 : 0.44)),
              ),
            }}
          >
            <Image
              source={{ uri: selection.photo.uri }}
              contentFit="contain"
              style={{ height: "100%", width: "100%" }}
            />
            <ZoomTarget
              uri={selection.photo.uri}
              label={manual ? "Item preview" : "Outfit preview"}
            />
          </View>
        ) : (
          <Image
            source={require("../../../assets/onboarding/closet-box.png")}
            contentFit="contain"
            style={{
              width: "100%",
              height: Math.min(
                (width - 48) * 0.82,
                Math.max(162, available - 505),
              ),
            }}
          />
        )}
        {!preview && (
          <Text className="font-body text-center text-ink text-[16px] leading-[22px] px-2">
            Import a photo and AUREL will identify your clothes and build your
            personal closet.
          </Text>
        )}
        {preview &&
          manual &&
          (["name", "category", "color"] as const).map((field) => (
            <TextInput
              key={field}
              accessibilityLabel={field}
              value={details[field]}
              editable={!busy}
              maxLength={90}
              placeholder={
                { name: "Item name", category: "Category", color: "Color" }[
                  field
                ]
              }
              placeholderTextColor={colors.muted}
              className="font-body text-ink text-[16px] rounded-[10px] border border-taupe min-h-[48px] px-4"
              onChangeText={(value) => {
                pending.current = null;
                setDetails((prev) => ({ ...prev, [field]: value }));
              }}
            />
          ))}
        <View className="flex-row items-center gap-3 px-2">
          <LockKeyhole size={19} color={colors.muted} />
          <Text className="flex-1 text-muted text-[13px] font-body">
            {manual
              ? "Your selected image will be saved privately in your closet without AI processing."
              : "AI imports send your photo to Google and item crops to Cloudflare. Google may use images to improve its models. Manual uploads skip AI."}
          </Text>
        </View>
        {!!notice && (
          <Text
            accessibilityLiveRegion="polite"
            className="font-body text-olive text-center"
          >
            {notice}
          </Text>
        )}
        {!!error && (
          <Text
            accessibilityRole="alert"
            className="font-body text-danger text-center"
          >
            {error}
          </Text>
        )}
        {blocked && (
          <Button
            label="Open settings"
            variant="outline"
            onPress={() =>
              Linking.openSettings().catch(() =>
                setError("Open your device settings to allow photo access."),
              )
            }
          />
        )}
        {busy ? (
          <View className="gap-3 items-center py-4">
            <ActivityIndicator color={colors.olive} />
            <Text
              accessibilityLiveRegion="polite"
              className="font-body text-ink text-center"
            >
              {status}
            </Text>
          </View>
        ) : selection ? (
          <>
            <Button
              label={manual ? "Add Item to Closet" : "Add Outfit to Closet"}
              onPress={add}
            />
            {!manual && (
              <Button
                label="Add this item manually"
                variant="outline"
                onPress={() => {
                  setManual(true);
                  setError("");
                  pending.current = null;
                  setSelection({ ...selection, id: randomUUID() });
                }}
              />
            )}
            <Pressable
              accessibilityRole="button"
              className="justify-center min-h-[44px]"
              onPress={reset}
            >
              <Text className="text-center font-body text-ink text-[16px]">
                Cancel
              </Text>
            </Pressable>
          </>
        ) : (
          <View className="gap-2 mt-auto">
            <Button label="Choose photos" onPress={() => pick()} />
            {Platform.OS !== "web" && (
              <Button
                label="Allow full access"
                variant="outline"
                onPress={() => pick(false, true)}
              />
            )}
            <Button
              label="Add items manually"
              variant="outline"
              onPress={() => pick(true)}
            />
            <Pressable
              accessibilityRole="link"
              className="min-h-[44px] justify-center"
              onPress={() => {
                reset();
                if (!items.length) router.navigate("/closet");
              }}
            >
              <Text className="font-body text-[17px] text-ink text-center">
                {items.length ? "Back to wardrobe" : "Skip"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Frame>
  );
}
