import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import type { Product } from "@/closet-api";

type Lists = { favorites: string[]; selected: string[] };
const empty: Lists = { favorites: [], selected: [] };

function useLists(account: string) {
  const key = "aurel.closet." + account;
  const [items, setItems] = useState<Product[]>([]);
  const [lists, setLists] = useState<Lists | null>(null);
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

  function toggle(list: keyof Lists, id: string) {
    setLists((current) => {
      if (!current) return current;
      const ids = current[list];
      return {
        ...current,
        [list]: ids.includes(id)
          ? ids.filter((value) => value !== id)
          : [...ids, id],
      };
    });
  }
  const byId = new Map(items.map((item) => [item.id, item]));
  const { favorites, selected } = lists ?? empty;
  const outfit = selected.flatMap((id) => byId.get(id) ?? []);
  return {
    items,
    setItems,
    ready: !!lists,
    favorites,
    selected,
    outfit,
    toggle,
  };
}

const Selection = createContext<ReturnType<typeof useLists> | null>(null);

export function SelectionProvider({
  account,
  children,
}: PropsWithChildren<{ account: string }>) {
  const value = useLists(account);
  return <Selection.Provider value={value}>{children}</Selection.Provider>;
}

export function useSelection() {
  const value = useContext(Selection);
  if (!value) throw new Error("Missing SelectionProvider");
  return value;
}
