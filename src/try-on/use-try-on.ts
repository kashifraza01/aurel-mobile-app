import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Picker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { request, prepare, ImportError } from "@/closet-api";
import { Expired } from "@/auth";
import { usePreferences } from "@/onboarding";
import { useSelection } from "@/wardrobe/selection";

import type { Curated } from "@/style-me/looks";
export type Session = {
  title?: string;
  id: string;
  state: "queued" | "running" | "ready" | "failed";
  count: number;
  created: string;
  looks: { url: string; favorite: boolean; itemIds?: string[] }[];
};
export type Library = { photo: string | null; sessions: Session[] };
type Page = "setup" | "tips" | "source" | "check" | "history" | "session";
const active = (s: Session) => s.state === "queued" || s.state === "running";

async function shareImage(url: string) {
  if (!/^https:\/\//i.test(url)) throw new ImportError("Invalid look link.");
  if (Platform.OS === "web") {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.download = "AUREL-look.jpg";
    if (navigator.share) await navigator.share({ title: "My AUREL look", url });
    else link.click();
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw new ImportError("Sharing is unavailable on this device.");
  const file = new File(Paths.cache, randomUUID() + ".jpg");
  try {
    await File.downloadFileAsync(url, file);
    await Sharing.shareAsync(file.uri, {
      mimeType: "image/jpeg",
      UTI: "public.jpeg",
      dialogTitle: "Share look",
    });
  } finally {
    if (file.exists) file.delete();
  }
}

export function useTryOn(profileMode = false) {
  const { token, logout, user } = usePreferences();
  const pendingKey = "aurel.try-on.pending." + user?.email;
  const {
    style,
    review: reviewId,
    profilePhoto,
  } = useLocalSearchParams<{
    profilePhoto?: string;
    style?: string;
    review?: string;
  }>();
  const { library, setLibrary, libraryFetched } = useSelection();
  const [returnProfile, setReturnProfile] = useState(false);
  const [page, setPage] = useState<Page>("setup");
  const [id, setId] = useState("");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [retryRefresh, setRetryRefresh] = useState<() => void>();
  const [blocked, setBlocked] = useState(false);
  const [asset, setAsset] = useState<Picker.ImagePickerAsset>();
  const [consent, setConsent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [fromHistory, setFromHistory] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const initial = useRef(!profileMode);
  const retry = useRef<() => void>(() => {});
  const running = library?.sessions.find(active);
  const current = library?.sessions.find((s) => s.id === id);
  const go = useCallback(
    (next: Page) => {
      if (next === "setup") {
        setAsset(undefined);
        void AsyncStorage.removeItem(pendingKey).catch(() => {});
      }
      setError("");
      setBlocked(false);
      setPage(next);
    },
    [pendingKey],
  );
  const open = (session: Session, history = false, i = 0) => {
    setId(session.id);
    setIndex(i);
    setFromHistory(history);
    go("session");
  };
  const lastReview = useRef<string | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      const [stamp, sessionId] = reviewId?.split("@") ?? [];
      const photo = Number(profilePhoto || 0) > Number(stamp || 0);
      const key = photo ? profilePhoto : reviewId;
      if (key && lastReview.current !== key) {
        lastReview.current = key;
        setReturnProfile(photo);
        initial.current = false;
        if (
          !photo &&
          sessionId &&
          library?.sessions.some((job) => job.id === sessionId)
        ) {
          setId(sessionId);
          setIndex(0);
          setFromHistory(true);
          go("session");
        } else go(photo ? "source" : "setup");
      }
    }, [reviewId, profilePhoto, go, library]),
  );
  const api = useCallback(
    <T>(path: string, signal: AbortSignal, body?: unknown) =>
      request<T>("/try-on" + path, token!, signal, body),
    [token],
  );
  useEffect(() => () => pending.current?.abort(), []);
  useFocusEffect(
    useCallback(() => {
      if (!token || busy) return;
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout>;
      let fetching = false;
      async function load() {
        if (fetching || controller.signal.aborted) return;
        fetching = true;
        setRetryRefresh(undefined);
        clearTimeout(timer);
        try {
          const [data, lastJob] = await Promise.all([
            api<Library>("", controller.signal),
            initial.current
              ? AsyncStorage.getItem(pendingKey).catch(() => null)
              : null,
          ]);
          if (controller.signal.aborted) return;
          const task = data.sessions.find(active);
          libraryFetched.current = task ? 0 : Date.now();
          setLibrary(data);
          if (initial.current) {
            initial.current = false;
            const latest = task ?? data.sessions.find((s) => s.id === lastJob);
            if (latest) {
              setId(latest.id);
              setPage("session");
            }
          }
          if (task) timer = setTimeout(load, 3000);
        } catch (e) {
          if (controller.signal.aborted) return;
          if (e instanceof Expired) void logout();
          else {
            // A background refresh must not replace an action's retry handler.
            setRetryRefresh(() => load);
          }
        } finally {
          fetching = false;
        }
      }
      if (initial.current || Date.now() - libraryFetched.current > 15000)
        void load();
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") void load();
        else clearTimeout(timer);
      });
      return () => {
        sub.remove();
        clearTimeout(timer);
        controller.abort();
      };
    }, [api, busy, logout, pendingKey, token, setLibrary, libraryFetched]),
  );

  async function run(
    label: string,
    action: (signal: AbortSignal) => Promise<void>,
  ) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    retry.current = () => void run(label, action);
    setBusy(label);
    setRetryRefresh(undefined);
    setError("");
    setBlocked(false);
    try {
      await action(controller.signal);
    } catch (e) {
      if (e instanceof Expired) void logout();
      else if (
        !controller.signal.aborted &&
        !(e instanceof Error && e.name === "AbortError")
      )
        setError(
          e instanceof ImportError
            ? e.message
            : "Couldn’t " + label.toLowerCase() + ". Please try again.",
        );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setBusy("");
    }
  }
  const review = useCallback(
    (photo: Picker.ImagePickerAsset) => {
      initial.current = false;
      setAsset(photo);
      setConsent(false);
      setConfirmed(false);
      go("check");
    },
    [go],
  );
  useEffect(() => {
    if (!profileMode && Platform.OS === "android")
      void Picker.getPendingResultAsync()
        .then((r) => {
          if (r && "assets" in r && r.assets) review(r.assets[0]);
        })
        .catch(() => {});
  }, [review, profileMode]);
  function pick(camera: boolean) {
    return run(camera ? "Open camera" : "Open gallery", async (signal) => {
      if (camera && Platform.OS !== "web") {
        const p = await Picker.requestCameraPermissionsAsync();
        if (!p.granted) {
          setBlocked(!p.canAskAgain);
          throw new ImportError(
            "Allow camera access or choose a photo from your gallery.",
          );
        }
      }
      const result = await (
        camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
      )({ mediaTypes: ["images"], quality: 1 });
      if (!signal.aborted && !result.canceled) review(result.assets[0]);
    });
  }
  function save() {
    if (!asset || !consent) return;
    return run("Check photo", async (signal) => {
      const data = await api<{ photo: string }>("/photo", signal, {
        photo: await prepare(asset),
      });
      if (signal.aborted) return;
      setLibrary((prev) => ({
        sessions: prev?.sessions ?? [],
        photo: data.photo,
      }));
      setConfirmed(true);
    });
  }
  function generate(
    ids: string[],
    count: number,
    resume?: Session,
    curated?: Curated,
  ) {
    if (running) return;
    const jobId = resume?.id ?? randomUUID();
    return run("Prepare looks", async (signal) => {
      const session = await api<Session>(resume ? "/retry" : "/start", signal, {
        id: jobId,
        ids,
        count,
        curated,
        style,
      });
      if (signal.aborted) return;
      libraryFetched.current = 0;
      void AsyncStorage.setItem(pendingKey, session.id).catch(() => {});
      setLibrary((prev) => ({
        photo: prev?.photo ?? null,
        sessions: [
          session,
          ...(prev?.sessions ?? []).filter((s) => s.id !== session.id),
        ],
      }));
      open(session);
    });
  }
  function toggleFavorite(session: Session, index: number) {
    const id = session.id;
    const favorite = !session.looks[index].favorite;
    return run("Update favorite", async (signal) => {
      await api("/favorite", signal, { id, index, favorite });
      if (signal.aborted) return;
      setLibrary(
        (prev) =>
          prev && {
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.id !== id
                ? s
                : {
                    ...s,
                    looks: s.looks.map((l, i) =>
                      i === index ? { ...l, favorite } : l,
                    ),
                  },
            ),
          },
      );
    });
  }
  return {
    page,
    go,
    open,
    busy,
    error:
      error ||
      (retryRefresh
        ? "Couldn’t refresh your try-on. Check your connection."
        : ""),
    blocked,
    asset,
    consent,
    setConsent,
    confirmed,
    pick,
    save,
    library,
    current,
    running,
    index,
    setIndex,
    generate,
    favorite: () => current && toggleFavorite(current, index),
    toggleFavorite,
    returnProfile,
    finishPhoto: () => {
      setReturnProfile(false);
      go("setup");
    },
    fromHistory,
    retry: () => (error ? retry.current() : retryRefresh?.()),
    share: () =>
      current && run("Share look", () => shareImage(current.looks[index].url)),
  };
}
