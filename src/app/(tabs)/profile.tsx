import { themed, useColors } from "@/appearance";
import * as Picker from "expo-image-picker";
import { request, prepare } from "@/closet-api";
import { Expired } from "@/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  Settings,
  SlidersHorizontal,
  UserRound,
  Camera,
  Search,
  ArrowDownAZ,
  ArrowDownWideNarrow,
} from "lucide-react-native";

import { Frame, useFrame, usePreferences, looks } from "@/onboarding";
import { useSelection } from "@/wardrobe/selection";
import { useCloset } from "@/use-closet";
import { photo, productName, lookProducts } from "@/wardrobe/products";
import { ItemAction } from "@/wardrobe/try-on";
import { ZoomTarget } from "@/image-zoom";
import { useTryOn, type Session } from "@/try-on/use-try-on";
import { useTryStyles, Button, Carousel, ResultActions } from "@/try-on/views";
import {
  Row,
  AccountSettings,
  type Panel,
  useSettingsStyles,
} from "@/profile/settings";

type Page =
  | "Profile"
  | "Style preferences"
  | "Saved"
  | "Edit profile"
  | "Try-on history"
  | "My try-on photo"
  | "Look"
  | Panel;

export default function Profile() {
  const s = useTryStyles();
  const styles = useSettingsStyles();
  const local = useLocalStyles();
  const c = useColors();
  const { top, width, available } = useFrame();
  const { user, choices, save, edit, token, logout } = usePreferences();
  const closet = useCloset();
  const { favorites, ready } = useSelection();
  const t = useTryOn(true);
  const [pages, setPages] = useState<Page[]>(["Profile"]);
  const page = pages[pages.length - 1];
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [stylesSelected, setStyles] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [alpha, sort] = useState(false);
  const [pieces, setPieces] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const avatarRequest = useRef<AbortController | null>(null);
  const freshUntil = useRef(0);
  const committing = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      avatarRequest.current?.abort();
    };
  }, []);
  const updateAvatar = useCallback(
    async (mode: "load" | "change" | "remove") => {
      if (
        !token ||
        (mode === "load" &&
          (Date.now() < freshUntil.current || avatarRequest.current))
      )
        return;
      avatarRequest.current?.abort();
      const controller = new AbortController();
      avatarRequest.current = controller;
      const { signal } = controller;
      try {
        let body;
        if (mode === "change") {
          const result = await Picker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.9,
          });
          if (result.canceled || signal.aborted) return;
          body = { photo: await prepare(result.assets[0]) };
        } else if (mode === "remove") body = { photo: null };
        if (signal.aborted) return;
        const result = await request<{ avatar_url: string | null }>(
          "/avatar",
          token,
          signal,
          body,
        );
        if (signal.aborted) return;
        setAvatarUrl(result.avatar_url);
        freshUntil.current = Date.now() + 5 * 60000;
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof Expired) void logout();
        else if (mode !== "load") throw error;
        else setError("Couldn’t load your profile photo.");
      } finally {
        if (avatarRequest.current === controller) avatarRequest.current = null;
      }
    },
    [token, logout],
  );
  useFocusEffect(
    useCallback(() => {
      void updateAvatar("load");
    }, [updateAvatar]),
  );
  const busy = pending || !!t.busy;
  const back = useCallback(() => {
    if (busy) return true;
    if (pages.length === 1) return false;
    setError("");
    setPages((prev) => prev.slice(0, -1));
    return true;
  }, [pages.length, busy]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", back);
      return () => sub.remove();
    }, [back]),
  );
  if (!user) return null;
  const settings = user.settings ?? {
    location: "",
    autoSave: true,
    showPhoto: true,
    notifications: false,
  };
  const sessions = t.library?.sessions ?? [];
  const photoUrl = t.library?.photo;
  const favoriteIds = new Set(favorites);
  const savedPieces = closet.items.filter((p) => favoriteIds.has(p.id));
  const all = sessions.flatMap((job) =>
    job.looks.map((look, index) => ({
      job,
      index,
      look,
      title:
        job.title ??
        "Look " +
          (index + 1) +
          " · " +
          new Date(job.created).toLocaleDateString(),
    })),
  );
  const saved = all.filter((x) => x.look.favorite);
  const history = page === "Try-on history";
  const needle = query.trim().toLowerCase();
  const results = (history ? all : saved).filter(
    ({ title, look }) =>
      !needle ||
      title.toLowerCase().includes(needle) ||
      lookProducts(closet.items, look.itemIds ?? []).some((item) =>
        productName(item).toLowerCase().includes(needle),
      ),
  );
  const products = savedPieces.filter((p) =>
    productName(p).toLowerCase().includes(needle),
  );
  if (alpha) {
    results.sort((a, b) => a.title.localeCompare(b.title));
    products.sort((a, b) => productName(a).localeCompare(productName(b)));
  }
  function open(next: Page) {
    setError("");
    if (next === "Edit profile") {
      setName(user!.name);
      setLocation(settings.location);
      setStyles(choices.styles);
    }
    if (next === "Saved" || next === "Try-on history") {
      setQuery("");
      sort(false);
      setPieces(false);
    }
    setPages((prev) => [...prev, next]);
  }
  async function commit(action: () => Promise<void>, close = false) {
    if (busy || committing.current) return;
    committing.current = true;
    setError("");
    setPending(true);
    try {
      await action();
      if (mounted.current && close) setPages((prev) => prev.slice(0, -1));
    } catch (e) {
      if (mounted.current)
        setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      committing.current = false;
      if (mounted.current) setPending(false);
    }
  }
  const changePhoto = () =>
    router.navigate({
      pathname: "/try-on",
      params: { profilePhoto: String(Date.now()) },
    });
  function show(job: Session, i: number) {
    t.open(job, true, i);
    open("Look");
  }
  const avatar = (size: number) => (
    <View
      style={[s.panel, { width: size, height: size, borderRadius: size / 2 }]}
    >
      {settings.showPhoto && avatarUrl ? (
        <Image
          source={avatarUrl}
          cachePolicy="memory"
          contentFit="cover"
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <Text
          style={[s.title, { fontSize: size * 0.34, lineHeight: size * 0.48 }]}
        >
          A
        </Text>
      )}
    </View>
  );
  const tile = (width - 52) / 2;
  const photoRow = (
    <Row
      icon={UserRound}
      title="My try-on photo"
      press={() => open("My try-on photo")}
    />
  );
  const cards = (rows: typeof all, preview = false) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {rows.map(({ job, index, look, title }) => (
        <View
          key={job.id + index}
          style={[styles.card, { width: preview ? (width - 62) / 3 : tile }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Open " + title}
            onPress={() => show(job, index)}
          >
            <Image
              source={look.url}
              style={{ width: "100%", aspectRatio: preview ? 0.74 : 0.8 }}
              cachePolicy="memory"
              contentPosition="top"
            />
            {!preview && (
              <Text
                style={[s.copy, { padding: 9, fontSize: 14 }]}
                numberOfLines={2}
              >
                {title}
              </Text>
            )}
          </Pressable>
          {!preview && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={look.favorite ? "Unsave look" : "Save look"}
              disabled={busy}
              onPress={() => t.toggleFavorite(job, index)}
              hitSlop={6}
              style={local.mark}
            >
              <Bookmark
                size={19}
                color={c.olive}
                fill={look.favorite ? c.olive : "transparent"}
              />
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
  return (
    <Frame>
      <View style={{ flex: 1, paddingTop: top }}>
        <View
          style={{
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {page !== "Profile" && (
            <Pressable
              style={{ position: "absolute", left: 18 }}
              accessibilityLabel="Back"
              accessibilityRole="button"
              onPress={back}
              hitSlop={12}
            >
              <ChevronLeft color={c.ink} />
            </Pressable>
          )}
          <Text
            accessibilityRole="header"
            style={[
              styles.heading,
              page === "Profile" && { letterSpacing: 10, paddingLeft: 10 },
            ]}
          >
            {page === "Profile" ? "AUREL" : page}
          </Text>
        </View>
        <ScrollView
          key={page}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 32,
            paddingTop: 12,
            gap: 16,
          }}
        >
          {(busy || (!t.library && !t.error)) && (
            <ActivityIndicator color={c.olive} />
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={styles.danger}>
              {error}
            </Text>
          )}
          {!!t.error && (
            <>
              <Text style={s.copy}>{t.error}</Text>
              <Button outline label="Retry try-on" press={t.retry} />
            </>
          )}
          {closet.error && (
            <Button
              outline
              label="Retry loading closet"
              press={closet.refresh}
            />
          )}
          {page === "Profile" && (
            <>
              <View style={[s.row, { gap: 18 }]}>
                {avatar(Math.min(146, width * 0.35))}
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={[s.title, { fontSize: 29, lineHeight: 32 }]}>
                    {user.name}
                  </Text>
                  <Text style={s.copy} selectable>
                    {user.email}
                  </Text>
                  {!!settings.location && (
                    <Text style={s.copy}>{settings.location}</Text>
                  )}
                  <Button
                    outline
                    label="Edit profile"
                    press={() => open("Edit profile")}
                    style={{ marginTop: 6, minHeight: 39, paddingVertical: 5 }}
                  />
                </View>
              </View>
              <View style={[s.row, local.stats]}>
                {[
                  [
                    "pieces",
                    closet.loading && !closet.items.length
                      ? "—"
                      : closet.items.length,
                  ],
                  ["saved looks", t.library ? saved.length : "—"],
                  [
                    "favorites",
                    ready && !closet.loading ? savedPieces.length : "—",
                  ],
                ].map(([label, value], i) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    onPress={() => {
                      if (!i) return router.navigate("/closet");
                      open("Saved");
                      setPieces(i === 2);
                    }}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      borderLeftWidth: i ? 1 : 0,
                      borderColor: c.line,
                    }}
                  >
                    <Text style={styles.heading}>{value}</Text>
                    <Text style={[s.copy, { fontSize: 13 }]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Text style={styles.heading}>Saved looks</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => open("Saved")}
                  hitSlop={8}
                  style={s.row}
                >
                  <Text style={s.copy}>View all ({saved.length})</Text>
                  <ChevronRight color={c.ink} size={17} />
                </Pressable>
              </View>
              {saved.length
                ? cards(saved.slice(0, 3), true)
                : t.library && (
                    <Button
                      outline
                      label="Create a look in Style Me"
                      press={() => router.navigate("/style-me")}
                    />
                  )}
              <View>
                <Row
                  icon={Heart}
                  title="Favorite pieces"
                  press={() => {
                    open("Saved");
                    setPieces(true);
                  }}
                />
                <Row
                  icon={Clock3}
                  title="Try-on history"
                  press={() => open("Try-on history")}
                />
                <Row
                  icon={SlidersHorizontal}
                  title="Style preferences"
                  press={() => open("Style preferences")}
                />
                {photoRow}
                <Row
                  icon={Settings}
                  title="Settings"
                  press={() => open("Settings")}
                />
              </View>
            </>
          )}
          {page === "Edit profile" && (
            <>
              <View style={{ alignItems: "center", gap: 10 }}>
                {avatar(132)}
                {avatarUrl && (
                  <Button
                    outline
                    label="Remove avatar"
                    disabled={busy}
                    press={() => commit(() => updateAvatar("remove"))}
                  />
                )}
                <Button
                  outline
                  label={avatarUrl ? "Change avatar" : "Add avatar"}
                  icon={Camera}
                  disabled={busy}
                  press={() => commit(() => updateAvatar("change"))}
                  style={{ alignSelf: "center", paddingHorizontal: 16 }}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  accessibilityLabel="Full name"
                  value={name}
                  onChangeText={setName}
                  style={styles.input}
                  maxLength={100}
                />
                <Text style={styles.label}>Sign-in email</Text>
                <Text
                  selectable
                  style={[styles.input, { backgroundColor: c.surface }]}
                >
                  {user.email}
                </Text>
                <Text style={styles.label}>Location</Text>
                <TextInput
                  accessibilityLabel="Location"
                  value={location}
                  onChangeText={setLocation}
                  placeholder="City (optional)"
                  placeholderTextColor={c.muted}
                  style={styles.input}
                  maxLength={100}
                />
              </View>
              <Text style={styles.heading}>My style</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {looks.map(([value]) => {
                  const chosen = stylesSelected.includes(value);
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: chosen }}
                      onPress={() =>
                        setStyles(
                          chosen
                            ? stylesSelected.filter((v) => v !== value)
                            : [...stylesSelected, value],
                        )
                      }
                      style={[
                        s.pill,
                        { backgroundColor: chosen ? c.olive : c.surface },
                      ]}
                    >
                      {chosen && <Check size={14} color={c.white} />}
                      <Text
                        style={[s.copy, { color: chosen ? c.white : c.ink }]}
                      >
                        {value}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {photoRow}
              <Button
                label="Save changes"
                disabled={!name.trim() || busy}
                press={() =>
                  commit(
                    () =>
                      save(
                        { ...choices, styles: stylesSelected },
                        {
                          name: name.trim(),
                          settings: { ...settings, location: location.trim() },
                        },
                      ),
                    true,
                  )
                }
              />
            </>
          )}
          {page === "Style preferences" && (
            <>
              {Object.entries(choices).map(([key, values]) => (
                <View key={key}>
                  <Text style={styles.heading}>
                    {key[0].toUpperCase() + key.slice(1)}
                  </Text>
                  <Text style={s.copy}>
                    {values.join(" · ") || "No preferences yet"}
                  </Text>
                </View>
              ))}
              <Button label="Edit preferences" press={edit} />
            </>
          )}
          {page === "My try-on photo" && (
            <>
              {photoUrl && (
                <View style={[s.panel, { height: available * 0.5 }]}>
                  <Image
                    cachePolicy="memory"
                    source={photoUrl}
                    contentFit="contain"
                    style={StyleSheet.absoluteFill}
                  />
                  <ZoomTarget label="My try-on photo" uri={photoUrl} />
                </View>
              )}
              <Text style={s.copy}>
                {t.running
                  ? "Wait for your current try-on to finish before changing your photo."
                  : "Use a clear, front-facing, full-length photo. Changing it won’t change your previous looks."}
              </Text>
              <Button
                label={photoUrl ? "Change photo" : "Add photo"}
                icon={Camera}
                press={changePhoto}
                disabled={!!t.running}
              />
            </>
          )}
          {(page === "Saved" || history) && (
            <>
              {!history && (
                <View style={[s.row, { gap: 0 }]}>
                  {[
                    "Looks (" + saved.length + ")",
                    "Pieces (" + savedPieces.length + ")",
                  ].map((label, i) => (
                    <Pressable
                      key={i}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: pieces === !!i }}
                      style={[
                        local.segment,
                        { backgroundColor: pieces === !!i ? c.olive : c.cream },
                      ]}
                      onPress={() => {
                        setPieces(!!i);
                        setQuery("");
                      }}
                    >
                      <Text
                        style={[
                          s.copy,
                          { color: pieces === !!i ? c.white : c.ink },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <View style={s.row}>
                <Search size={19} color={c.muted} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholderTextColor={c.muted}
                  placeholder={
                    pieces ? "Search favorite pieces" : "Search looks"
                  }
                  value={query}
                  onChangeText={setQuery}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    alpha ? "Sort newest first" : "Sort alphabetically"
                  }
                  onPress={() => sort(!alpha)}
                  hitSlop={8}
                >
                  {alpha ? (
                    <ArrowDownAZ color={c.olive} />
                  ) : (
                    <ArrowDownWideNarrow color={c.ink} />
                  )}
                </Pressable>
              </View>
              {history &&
                sessions
                  .filter((job) => job.state !== "ready")
                  .map((job) => (
                    <Button
                      key={job.id}
                      outline
                      label={
                        job.state === "failed"
                          ? "Review incomplete try-on"
                          : "View generation progress"
                      }
                      press={() =>
                        router.navigate({
                          pathname: "/try-on",
                          params: { review: Date.now() + "@" + job.id },
                        })
                      }
                    />
                  ))}
              {!(pieces ? products : results).length && (
                <Text style={s.copy}>
                  {query
                    ? "No matches found."
                    : pieces
                      ? "Tap the heart on a closet piece to save it here."
                      : history
                        ? "No completed looks yet."
                        : "Bookmark a look in TryOn to save it here."}
                </Text>
              )}
              {pieces ? (
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}
                >
                  {products.map((item) => (
                    <View key={item.id} style={[styles.card, { width: tile }]}>
                      <View style={{ height: tile }}>
                        <Image
                          source={photo(item, "front")}
                          style={StyleSheet.absoluteFill}
                          contentFit="contain"
                        />
                        <ZoomTarget
                          uri={photo(item, "front")}
                          label={productName(item)}
                        />
                      </View>
                      <Text style={[s.copy, { paddingHorizontal: 8 }]}>
                        {productName(item)}
                      </Text>
                      <View
                        style={[s.row, { justifyContent: "space-between" }]}
                      >
                        <ItemAction item={item} favorite />
                        <ItemAction item={item} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                cards(results)
              )}
            </>
          )}
          {page === "Look" && t.current && (
            <>
              <Carousel
                closet={closet}
                session={t.current}
                index={t.index}
                setIndex={t.setIndex}
                height={Math.max(260, available * 0.48)}
                favorite={t.favorite}
                share={t.share}
              />
              {t.current.state !== "failed" && (
                <ResultActions
                  saved={!!t.current.looks[t.index]?.favorite}
                  favorite={t.favorite}
                  share={t.share}
                />
              )}
            </>
          )}
          <AccountSettings
            page={page}
            open={open}
            settings={settings}
            busy={busy}
            commit={commit}
          />
        </ScrollView>
      </View>
    </Frame>
  );
}
const useLocalStyles = themed((c) =>
  StyleSheet.create({
    stats: {
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.line,
      paddingVertical: 14,
      gap: 0,
    },
    mark: {
      position: "absolute",
      top: 8,
      right: 8,
      borderRadius: 8,
      backgroundColor: c.cream,
      padding: 6,
    },
    segment: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: c.olive,
      borderRadius: 6,
    },
  }),
);
