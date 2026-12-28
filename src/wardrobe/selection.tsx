import { selectionAsync } from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import type { Product } from "@/closet-api";
import type { Library } from "@/try-on/use-try-on";
import { View } from "react-native";
import { DeletionNotice } from "./deletion-notice";

import { filterLooks, selectionIds, type Curated } from "@/style-me/looks";
type Lists = { curated?: Curated; favorites: string[]; selected: string[] };
const empty: Lists = { favorites: [], selected: [] };

function useLists(account: string, onDelete: (count: number) => void) {
  const key = "aurel.closet." + account;
  const [items, updateItems] = useState<Product[]>([]);
  const [library, setLibrary] = useState<Library>();
  const [lists, setLists] = useState<Lists | null>(null);
  const lastFetch = useRef({ revision: -1, at: 0 });
  const libraryFetched = useRef(0);
  const deleted = useRef(new Set<string>());
  // A refresh started before a deletion may complete after it.
  const setItems = useCallback((rows: Product[]) => {
    updateItems(rows.filter((row) => !deleted.current.has(row.id)));
    const available = new Set(rows.map((row) => row.id));
    setLists((current) =>
      current?.curated?.looks.some((group) =>
        group.some((id) => !available.has(id)),
      )
        ? {
            ...current,
            curated: filterLooks(current.curated, (group) =>
              group.every((id) => available.has(id)),
            ),
          }
        : current,
    );
  }, []);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!active) return;
        const saved = raw && JSON.parse(raw);
        setLists(
          Array.isArray(saved?.favorites) && Array.isArray(saved?.selected)
            ? saved
            : empty,
        );
      })
      .catch(() => {
        if (active) setLists(empty);
      });
    return () => {
      active = false;
    };
  }, [key]);

  useEffect(() => {
    if (lists)
      AsyncStorage.setItem(key, JSON.stringify(lists)).catch(() =>
        console.warn("Could not save closet choices on this device."),
      );
  }, [key, lists]);

  function forget(ids: string[]) {
    for (const id of ids) deleted.current.add(id);
    const keep = (id: string) => !deleted.current.has(id);
    updateItems((current) => current.filter((row) => keep(row.id)));
    setLists(
      (current) =>
        current && {
          curated: filterLooks(current.curated, (group) => group.every(keep)),
          selected: current.selected.filter(keep),
          favorites: current.favorites.filter(keep),
        },
    );
    onDelete(ids.length);
  }
  function setCurated(curated?: Curated) {
    setLists((current) => current && { ...current, curated });
  }
  function toggle(list: "favorites" | "selected", id: string) {
    if (!lists) return;
    void selectionAsync().catch(() => {});
    setLists((current) => {
      if (!current) return current;
      const ids = current[list];
      if (
        list === "selected" &&
        current.curated?.looks.some((group) => group.includes(id))
      ) {
        return {
          ...current,
          selected: ids.filter((value) => value !== id),
          curated: filterLooks(current.curated, (group) => !group.includes(id)),
        };
      }
      return {
        ...current,
        [list]: ids.includes(id)
          ? ids.filter((value) => value !== id)
          : [...ids, id],
      };
    });
  }
  const byId = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );
  const { favorites, curated } = lists ?? empty;
  const selected = selectionIds(lists?.selected ?? [], curated);
  const outfit = selected.flatMap((id) => byId.get(id) ?? []);
  return {
    lastFetch,
    libraryFetched,
    library,
    setLibrary,
    items,
    forget,
    setItems,
    ready: !!lists,
    favorites,
    selected,
    curated,
    setCurated,
    outfit,
    toggle,
  };
}

const Selection = createContext<ReturnType<typeof useLists> | null>(null);

export function SelectionProvider({
  account,
  children,
}: PropsWithChildren<{ account: string }>) {
  // Keep the confirmation alive even if deleting the last piece unmounts the wardrobe.
  const [notice, setNotice] = useState<{ id: number; count: number }>();
  const dismiss = useCallback(() => setNotice(undefined), []);
  const value = useLists(account, (count) =>
    setNotice({ id: Date.now(), count }),
  );
  return (
    <Selection.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {notice && (
          <DeletionNotice
            key={notice.id}
            count={notice.count}
            dismiss={dismiss}
          />
        )}
      </View>
    </Selection.Provider>
  );
}

export function useSelection() {
  const value = useContext(Selection);
  if (!value) throw new Error("Missing SelectionProvider");
  return value;
}
