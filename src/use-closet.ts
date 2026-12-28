import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Expired } from "./auth";
import { listItems } from "./closet-api";
import { useSelection } from "./wardrobe/selection";
import { usePreferences } from "./onboarding";

// Share recent results across focused tabs. Mutations and pull-to-refresh bypass the window.
export function useCloset(enabled = true) {
  const { token, logout, closetRevision, refreshCloset } = usePreferences();
  const { items, setItems, lastFetch } = useSelection();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (!token || !enabled) return;
      if (
        lastFetch.current.revision === closetRevision &&
        Date.now() - lastFetch.current.at < 30000
      ) {
        setLoading(false);
        setError(false);
        return;
      }
      const controller = new AbortController();
      const { signal } = controller;
      setLoading(true);
      setError(false);
      listItems(token, signal, closetRevision)
        .then((result) => {
          if (signal.aborted) return;
          lastFetch.current = { revision: closetRevision, at: Date.now() };
          setItems(result.items);
        })
        .catch((e) => {
          if (signal.aborted) return;
          if (e instanceof Expired) void logout();
          else setError(true);
        })
        .finally(() => {
          if (!signal.aborted) setLoading(false);
        });
      return () => controller.abort();
    }, [token, closetRevision, logout, setItems, enabled, lastFetch]),
  );
  return { items, loading, error, refresh: refreshCloset };
}
