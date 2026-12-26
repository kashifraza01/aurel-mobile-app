import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import {
  Bookmark,
  Camera,
  Check,
  ChevronLeft,
  History,
  ImageIcon,
  Info,
  RefreshCw,
} from "lucide-react-native";
import { colors as c } from "@/design-system";
import { Frame, useFrame } from "@/onboarding";
import { useCloset } from "@/use-closet";
import { useSelection } from "@/wardrobe/selection";
import { Piece } from "@/wardrobe/piece";
import { photo } from "@/wardrobe/products";
import { useTryOn } from "@/try-on/use-try-on";
import {
  Button,
  Carousel,
  Empty,
  Portrait,
  Progress,
  s,
  Tips,
} from "@/try-on/views";

export default function TryOn() {
  const t = useTryOn();
  const { outfit, ready } = useSelection();
  const closet = useCloset();
  const { top, width, available } = useFrame();
  const [ids, setIds] = useState<string[]>([]);
  const [count, setCount] = useState(3);
  const [onlySaved, setOnlySaved] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { page, go, library, current, busy, asset } = t;
  const photoUri = library?.photo;
  const sessions = library?.sessions ?? [];
  const chosen = outfit
    .filter((item) => ids.includes(item.id))
    .map((item) => item.id);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [page, t.error]);
  const back = useCallback(() => {
    if (busy) return true;
    if (page === "setup") router.navigate("/closet");
    else if (page === "session" && t.fromHistory) go("history");
    else go("setup");
    return true;
  }, [busy, page, t.fromHistory, go]);
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener("hardwareBackPress", back);
      return () => listener.remove();
    }, [back]),
  );
  const result = page === "session" && current?.state === "ready";
  const stage = Math.max(265, Math.min(width - 38, available - 423));
  const actions = (
    <View style={[s.row, { gap: 8 }]}>
      <Button
        outline
        style={{ flex: 1.24 }}
        label="Choose from gallery"
        icon={ImageIcon}
        press={() => t.pick(false)}
      />
      <Button
        style={{ flex: 1 }}
        label="Take a photo"
        icon={Camera}
        press={() => t.pick(true)}
      />
    </View>
  );
  const history = sessions.filter(
    (job) => !onlySaved || job.looks.some((l) => l.favorite),
  );
  return (
    <Frame>
      <View style={{ paddingTop: top, flex: 1 }}>
        <View
          style={[
            s.row,
            {
              paddingHorizontal: 10,
              height: 48,
              justifyContent: "space-between",
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[s.round, { backgroundColor: "transparent" }]}
            hitSlop={6}
            onPress={back}
          >
            <ChevronLeft size={23} color={c.ink} strokeWidth={1.6} />
          </Pressable>
          <Text
            style={{
              position: "absolute",
              left: 70,
              right: 70,
              textAlign: "center",
              fontFamily: "AurelSerif",
              letterSpacing: 9,
              paddingLeft: 9,
              fontSize: 21,
              color: c.ink,
            }}
          >
            AUREL
          </Text>
          <View style={s.row}>
            {page === "setup" && sessions.length > 0 && (
              <Pressable
                accessibilityLabel="Try-on history"
                accessibilityRole="button"
                hitSlop={6}
                onPress={() => go("history")}
              >
                <History color={c.ink} size={21} strokeWidth={1.6} />
              </Pressable>
            )}
            {page === "setup" && (
              <Pressable
                style={[s.round, { backgroundColor: "transparent" }]}
                accessibilityRole="button"
                accessibilityLabel="Photo tips"
                onPress={() => go("tips")}
              >
                <Info size={21} strokeWidth={1.6} color={c.ink} />
              </Pressable>
            )}
            {result && (
              <Pressable
                accessibilityLabel="Toggle saved look"
                accessibilityRole="button"
                hitSlop={12}
                disabled={!!busy}
                onPress={t.favorite}
                style={{ marginRight: 12 }}
              >
                <Bookmark
                  size={22}
                  color={c.ink}
                  fill={
                    current.looks[t.index]?.favorite ? c.olive : "transparent"
                  }
                />
              </Pressable>
            )}
          </View>
        </View>
        <ScrollView
          key={page}
          ref={scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 21,
            paddingTop: 9,
            paddingBottom: 18,
            gap: 15,
          }}
        >
          {!!t.error && (
            <View style={[s.panel, { padding: 12, gap: 8 }]}>
              <Text accessibilityRole="alert" style={s.copy}>
                {t.error}
              </Text>
              <View style={s.row}>
                <Button
                  label="Retry"
                  outline
                  press={t.retry}
                  style={{ flex: 1 }}
                />
                {t.blocked && (
                  <Button
                    label="Settings"
                    press={() => void Linking.openSettings()}
                    style={{ flex: 1 }}
                  />
                )}
              </View>
            </View>
          )}
          {!library && !t.error && <ActivityIndicator color={c.olive} />}
          {page === "setup" && library && (
            <>
              <View>
                <Text style={s.title}>Virtual Try-On</Text>
                <Text style={[s.copy, { fontSize: width < 400 ? 14 : 15 }]}>
                  See new looks on you using pieces from your closet.
                </Text>
              </View>
              {t.running && (
                <Button
                  label="View generation progress"
                  press={() => t.open(t.running!)}
                />
              )}
              {photoUri ? (
                <View style={[s.panel, { height: stage }]}>
                  <Image
                    source={photoUri}
                    style={StyleSheet.absoluteFill}
                    contentFit="contain"
                    cachePolicy="memory"
                  />
                  <Pressable
                    disabled={!!t.running}
                    style={[
                      s.pill,
                      { position: "absolute", bottom: 11, right: 9 },
                    ]}
                    accessibilityRole="button"
                    onPress={() => go("source")}
                  >
                    <RefreshCw color={c.ink} size={16} />
                    <Text style={[s.copy, { fontSize: 13 }]}>Change photo</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Empty height={stage - 62} />
                  {actions}
                </>
              )}
              <View style={[s.line, { gap: 12 }]}>
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <Text style={s.label}>SELECT PIECES TO TRY</Text>
                  <Text style={[s.copy, { fontSize: 12, color: c.muted }]}>
                    {chosen.length} SELECTED
                  </Text>
                </View>
                {closet.error && (
                  <Button
                    outline
                    label="Retry loading pieces"
                    press={closet.refresh}
                  />
                )}
                {outfit.length ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {outfit.map((item) => {
                      const checked = ids.includes(item.id);
                      return (
                        <Pressable
                          key={item.id}
                          accessibilityLabel={item.name}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked }}
                          onPress={() =>
                            setIds((list) =>
                              checked
                                ? list.filter((v) => v !== item.id)
                                : [...list, item.id],
                            )
                          }
                          style={[
                            s.thumb,
                            {
                              width: Math.max(53, (width - 72) / 6),
                              height: 79,
                              borderColor: checked ? c.olive : "transparent",
                            },
                          ]}
                        >
                          <Piece
                            key={photo(item, "front")}
                            uri={photo(item, "front")}
                          />
                          {checked && (
                            <View
                              style={[
                                s.check,
                                { position: "absolute", bottom: 2, right: 2 },
                              ]}
                            >
                              <Check color="white" size={14} />
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : !ready || closet.loading ? (
                  <ActivityIndicator color={c.olive} />
                ) : (
                  <Button
                    outline
                    label="Add pieces from Closet"
                    press={() => router.navigate("/closet")}
                  />
                )}
              </View>
              <View
                style={[s.row, s.line, { justifyContent: "space-between" }]}
              >
                <Text style={s.label}>LOOKS</Text>
                <View
                  style={{
                    flexDirection: "row",
                    width: "67%",
                    borderRadius: 30,
                    borderWidth: 1,
                    borderColor: "#CEBEA7",
                  }}
                >
                  {[2, 3].map((n) => (
                    <Pressable
                      key={n}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: count === n }}
                      hitSlop={{ top: 6, bottom: 6 }}
                      onPress={() => setCount(n)}
                      style={{
                        flex: 1,
                        height: 31,
                        borderRadius: 24,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: count === n ? c.olive : "transparent",
                      }}
                    >
                      <Text
                        style={[
                          s.label,
                          {
                            fontFamily: "AurelSans",
                            color: count === n ? c.white : c.ink,
                          },
                        ]}
                      >
                        {n} LOOKS
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Button
                label={"Generate " + count + " looks"}
                disabled={!photoUri || !chosen.length || !!t.running || !!busy}
                press={() => t.generate(chosen, count)}
              />
            </>
          )}
          {page === "tips" && <Tips choose={() => go("source")} />}
          {page === "source" && (
            <>
              <Text style={s.title}>Start with your photo</Text>
              <Text style={s.copy}>
                Use a clear, full-length photo of yourself with a simple
                background.
              </Text>
              {actions}
            </>
          )}
          {page === "check" && asset && (
            <>
              <Text
                style={[
                  s.title,
                  { fontFamily: "AurelItalic", textAlign: "center" },
                ]}
              >
                Check your photo
              </Text>
              <Text style={[s.label, { textAlign: "center" }]}>
                MAKE SURE IT LOOKS RIGHT
              </Text>
              <Portrait
                uri={asset.uri}
                height={Math.max(295, available - 399)}
              />
              {t.confirmed ? (
                <>
                  <View
                    style={[
                      s.pill,
                      { alignSelf: "center", backgroundColor: c.surface },
                    ]}
                  >
                    <Check color={c.olive} size={18} />
                    <Text style={s.copy}>Full body detected</Text>
                  </View>
                  <Button label="CONTINUE" press={() => go("setup")} />
                </>
              ) : (
                <>
                  <Pressable
                    style={s.row}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: t.consent }}
                    onPress={() => t.setConsent(!t.consent)}
                  >
                    <View
                      style={[
                        s.check,
                        {
                          borderRadius: 5,
                          borderWidth: 1,
                          borderColor: c.olive,
                          backgroundColor: t.consent ? c.olive : "transparent",
                        },
                      ]}
                    >
                      {t.consent && <Check color="white" size={16} />}
                    </View>
                    <Text style={[s.copy, { flex: 1 }]}>
                      Use this photo to generate my try-on
                    </Text>
                  </Pressable>
                  <Text style={[s.copy, { fontSize: 13, color: c.muted }]}>
                    Gemini checks framing. AUREL saves your photo privately and
                    sends it to Cloudflare when you generate looks.
                  </Text>
                  <Button
                    label="USE THIS PHOTO"
                    disabled={!t.consent}
                    press={t.save}
                  />
                  <Button
                    outline
                    label="CHOOSE ANOTHER"
                    press={() => go("source")}
                  />
                </>
              )}
            </>
          )}
          {page === "history" && (
            <>
              <Text style={s.title}>Your looks</Text>
              <Button
                outline
                label={onlySaved ? "Show all looks" : "Saved only"}
                icon={Bookmark}
                press={() => setOnlySaved(!onlySaved)}
              />
              {!history.length && (
                <Text style={s.copy}>No saved looks yet.</Text>
              )}
              {history.map((job) => (
                <View key={job.id} style={[s.line, { gap: 8 }]}>
                  <Text style={s.copy}>
                    {new Date(job.created).toLocaleDateString()} ·{" "}
                    {job.looks.length} of {job.count} looks
                  </Text>
                  <View style={s.row}>
                    {job.looks.map((look, i) =>
                      onlySaved && !look.favorite ? null : (
                        <Pressable
                          key={i}
                          accessibilityRole="button"
                          accessibilityLabel={"Open look " + (i + 1)}
                          style={{ width: "31%", aspectRatio: 0.8 }}
                          onPress={() => t.open(job, true, i)}
                        >
                          <Image
                            source={look.url}
                            style={{ flex: 1, borderRadius: 10 }}
                            cachePolicy="memory"
                          />
                        </Pressable>
                      ),
                    )}
                  </View>
                  {job.state !== "ready" && (
                    <Button
                      label={
                        job.state === "failed"
                          ? "Review incomplete looks"
                          : "View progress"
                      }
                      press={() => t.open(job, true)}
                    />
                  )}
                </View>
              ))}
            </>
          )}
          {page === "session" && current && (
            <>
              {current.state === "failed" && (
                <>
                  <Text style={s.title}>Let’s try again</Text>
                  <Text style={s.copy}>
                    We couldn’t finish look {current.looks.length + 1} of{" "}
                    {current.count}. Your completed looks are saved.
                  </Text>
                  <Button
                    label="Retry"
                    disabled={!!t.running}
                    press={() => t.generate([], current.count, current)}
                  />
                  <Button
                    outline
                    label="Start a new try-on"
                    press={() => go("setup")}
                  />
                </>
              )}
              {current.state === "ready" || current.state === "failed"
                ? current.looks.length > 0 && (
                    <Carousel
                      key={current.id}
                      session={current}
                      index={t.index}
                      setIndex={t.setIndex}
                      height={Math.max(
                        300,
                        Math.min((width - 42) * 1.24, available - 377),
                      )}
                      favorite={t.favorite}
                      share={t.share}
                    />
                  )
                : photoUri && (
                    <Progress
                      session={current}
                      uri={photoUri}
                      height={Math.max(290, available - 395)}
                      background={() => router.navigate("/closet")}
                    />
                  )}
            </>
          )}
        </ScrollView>
        {!!busy && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: "#F8F5EECC",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              },
            ]}
          >
            <ActivityIndicator size="large" color={c.olive} />
            <Text style={s.copy}>{busy}…</Text>
          </View>
        )}
      </View>
    </Frame>
  );
}
