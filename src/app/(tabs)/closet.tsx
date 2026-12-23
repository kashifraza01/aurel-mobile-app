import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { Button, colors, SectionHeading, Typography } from "@/design-system";
import { Frame, looks, useFrame, usePreferences } from "@/onboarding";
import { listItems, type Product } from "@/closet-api";
import { Expired } from "@/auth";

function Piece({ item, refresh }: { item: Product; refresh: () => void }) {
  const [side, setSide] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const current =
    item.views.find((v) => v.view === (side ? "side" : "front")) ??
    item.views[0];
  const pair = item.views.length > 1;
  return (
    <View className="w-[48%] gap-1">
      <Pressable
        accessibilityRole={pair || failed ? "button" : "image"}
        accessibilityLabel={
          failed ? "Reload photos" : item.name + ", " + current.view
        }
        accessibilityHint={
          pair ? "Switch between front and side views" : undefined
        }
        disabled={!pair && !failed}
        onPress={() => {
          setReady(false);
          if (failed) {
            setFailed(false);
            refresh();
          } else setSide(!side);
        }}
        className="rounded-xl bg-surface items-center justify-center overflow-hidden"
        style={{ aspectRatio: 0.8 }}
      >
        {failed ? (
          <Text className="font-body text-center text-olive">Reload photo</Text>
        ) : (
          <>
            {!ready && (
              <ActivityIndicator
                style={{ position: "absolute" }}
                color={colors.olive}
              />
            )}
            <Image
              key={current.url}
              source={{ uri: current.url }}
              resizeMode="contain"
              style={{ width: "94%", height: "93%" }}
              onLoad={() => setReady(true)}
              onError={() => setFailed(true)}
            />
          </>
        )}
        {pair && !failed && (
          <Text className="absolute bottom-2 right-2 bg-cream text-ink rounded-full px-2 py-1 font-body text-[12px]">
            {side ? "Side" : "Front"} ↔
          </Text>
        )}
      </Pressable>
      <Text className="font-display text-ink text-[22px] mt-1">
        {item.name}
      </Text>
      <Text className="font-body text-muted text-[13px]">
        {item.color} · {item.category}
      </Text>
    </View>
  );
}
export default function Closet() {
  const {
    choices,
    edit,
    token,
    logout,
    closetRevision: revision,
    refreshCloset: refresh,
  } = usePreferences();
  const { top } = useFrame();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const saved = looks.filter(([name]) => choices.styles.includes(name));
  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      const control = new AbortController();
      setLoading(true);
      setError(false);
      listItems(token, control.signal, revision)
        .then((result) => {
          if (!control.signal.aborted) setItems(result.items);
        })
        .catch((e) => {
          if (control.signal.aborted) return;
          if (e instanceof Expired) void logout();
          else setError(true);
        })
        .finally(() => {
          if (!control.signal.aborted) setLoading(false);
        });
      return () => control.abort();
    }, [token, revision, logout]),
  );
  return (
    <Frame>
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{
          justifyContent: "space-between",
          marginBottom: 20,
        }}
        contentContainerStyle={{
          paddingTop: top + 10,
          paddingHorizontal: 22,
          paddingBottom: 28,
        }}
        refreshing={loading && items.length > 0}
        onRefresh={refresh}
        ListHeaderComponent={
          <View className="gap-4 mb-5">
            <Text
              className="font-display text-ink text-center text-[23px]"
              style={{ letterSpacing: 10, paddingLeft: 10 }}
            >
              AUREL
            </Text>
            <View className="flex-row items-center justify-between">
              <Text
                accessibilityRole="header"
                className="text-ink text-[40px]"
                style={{ fontFamily: "AurelItalic" }}
              >
                My closet
              </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.navigate("/home")}
                className="min-h-[44px] justify-center"
              >
                <Text className="font-strong text-olive underline">
                  Add outfit
                </Text>
              </Pressable>
            </View>
            {error && (
              <View className="gap-3">
                <Typography>Couldn’t refresh your closet.</Typography>
                <Button label="Try again" variant="outline" onPress={refresh} />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.olive} />
          ) : error ? undefined : (
            <View className="gap-4 mb-5">
              <Typography>
                Your closet is empty. Add a photo to start your collection.
              </Typography>
              <Button
                label="Choose an outfit"
                onPress={() => router.navigate("/home")}
              />
            </View>
          )
        }
        renderItem={({ item }) => <Piece item={item} refresh={refresh} />}
        ListFooterComponent={
          <View className="gap-4 mt-4">
            <SectionHeading>Saved styles</SectionHeading>
            <View className="flex-row flex-wrap gap-3">
              {saved.map(([style, source]) => (
                <Pressable
                  accessibilityRole="link"
                  key={style}
                  accessibilityLabel={"Preview " + style + " in TryOn"}
                  onPress={() =>
                    router.navigate({ pathname: "/try-on", params: { style } })
                  }
                >
                  <Image
                    source={source}
                    style={{ width: 92, height: 128 }}
                    className="rounded-xl"
                  />
                  <Typography>{style}</Typography>
                </Pressable>
              ))}
            </View>
            <Button label="Choose styles" variant="outline" onPress={edit} />
          </View>
        }
      />
    </Frame>
  );
}
