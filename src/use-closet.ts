import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Expired } from "./auth";
import { listItems } from "./closet-api";
import { useSelection } from "./wardrobe/selection";
import { usePreferences } from "./onboarding";

// Reissue signed URLs on focus or after an import, keeping the current
// collection visible during a refresh.
export function useCloset(enabled = true) {
  const { token, logout, closetRevision, refreshCloset } = usePreferences();
  const { items, setItems } = useSelection();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (!token || !enabled) return;
      const controller = new AbortController();
      const { signal } = controller;
      setLoading(true);
      setError(false);
      listItems(token, signal, closetRevision)
        .then((result) => {
          if (!signal.aborted) setItems(result.items);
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
    }, [token, closetRevision, logout, setItems, enabled]),
  );
  return { items, loading, error, refresh: refreshCloset };
}
