import { themed, useColors } from "@/appearance";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Check, Trash2, X } from "lucide-react-native";
import { deletePieces, ImportError, type Product } from "@/closet-api";
import { Expired } from "@/auth";

import { useFrame, usePreferences } from "@/onboarding";
import { useSelection } from "./selection";
import { Piece } from "./piece";
import { photo, productName } from "./products";

export function DeleteButton({ onPress }: { onPress: () => void }) {
  const styles = useLocalStyles();
  const c = useColors();
  return (
    <Pressable
      accessibilityLabel="Delete pieces or outfits"
      accessibilityRole="button"
      style={styles.icon}
      onPress={onPress}
    >
      <Trash2 size={21} color={c.danger} strokeWidth={1.7} />
    </Pressable>
  );
}

export function DeletePieces({
  item,
  close,
  done,
}: {
  item?: Product;
  close: () => void;
  done: () => void;
}) {
  const styles = useLocalStyles();
  const c = useColors();
  const { items, ready, forget } = useSelection();
  const { token, logout } = usePreferences();
  const { top, bottom } = useFrame();
  const [ids, setIds] = useState<string[]>(item ? [item.id] : []);
  const [confirm, setConfirm] = useState(!!item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const marked = new Set(ids);
  const selected = items.filter((p) => marked.has(p.id));
  const count = selected.length;
  const entireWardrobe = count > 0 && count === items.length;
  const label = count === 1 ? "1 piece" : count + " pieces";
  function back() {
    if (controller.current) return;
    setError("");
    if (confirm && !item) setConfirm(false);
    else close();
  }
  async function remove() {
    if (!token || !ready || !count || controller.current) return;
    const task = new AbortController();
    controller.current = task;
    setBusy(true);
    setError("");
    try {
      const requested = selected.map((p) => p.id);
      const result = await deletePieces(token, task.signal, requested);
      if (task.signal.aborted) return;
      const removed = new Set(result.removed);
      if (!requested.every((id) => removed.has(id)))
        throw new ImportError("Couldn’t confirm every deletion. Please retry.");
      forget(requested);
      done();
    } catch (e) {
      if (task.signal.aborted) return;
      if (e instanceof Expired) void logout();
      else
        setError(
          e instanceof ImportError
            ? e.message
            : "Couldn’t delete the selected pieces. Please retry.",
        );
    } finally {
      controller.current = null;
      if (!task.signal.aborted) setBusy(false);
    }
  }
  const groups = new Map<string, string[]>();
  for (const p of items) {
    const key = p.outfitId ?? p.id;
    const group = groups.get(key);
    if (group) group.push(p.id);
    else groups.set(key, [p.id]);
  }
  const available = confirm ? selected : items;
  return (
    <Modal transparent animationType="fade" onRequestClose={back}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.panel,
            { paddingTop: top + 6, paddingBottom: bottom + 8 },
          ]}
        >
          <View style={styles.row}>
            <Text style={styles.heading}>
              {confirm
                ? "Delete " +
                  (entireWardrobe && count > 1 ? "all " : "") +
                  label +
                  "?"
                : "Delete pieces"}
            </Text>
            <Pressable
              style={styles.icon}
              onPress={back}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Cancel deletion"
            >
              <X color={c.ink} />
            </Pressable>
          </View>
          {confirm ? (
            <Text style={styles.copy}>
              {count === 1 ? "This piece" : "These pieces"} will be removed from
              your wardrobe, favorites and Try-On list. Your photo and generated
              looks will stay. This cannot be undone.
            </Text>
          ) : (
            <View style={styles.row}>
              <Text style={[styles.copy, { flex: 1, color: c.muted }]}>
                {count} of {items.length} selected
              </Text>
              <Pressable
                testID="review-delete-all"
                accessibilityRole="button"
                accessibilityLabel={
                  items.length === 1
                    ? "Delete the only wardrobe piece"
                    : "Delete all " + items.length + " wardrobe pieces"
                }
                accessibilityHint="Review all pieces before confirming"
                disabled={!ready || !items.length}
                style={styles.deleteAll}
                onPress={() => {
                  // Freeze the reviewed IDs. Later imports must never join this deletion.
                  setIds(items.map((p) => p.id));
                  setConfirm(true);
                }}
              >
                <Trash2 size={17} color={c.danger} />
                <Text
                  style={[
                    styles.copy,
                    { color: c.danger, fontFamily: "AurelBold" },
                  ]}
                >
                  Delete all
                </Text>
              </Pressable>
            </View>
          )}
          <FlatList
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={5}
            key={confirm ? "review" : "select"}
            style={{ flex: 1 }}
            data={available}
            keyExtractor={(p) => p.id}
            renderItem={({ item: p }) => {
              const checked = marked.has(p.id);
              const group = groups.get(p.outfitId ?? p.id)!;
              const all = group.every((id) => marked.has(id));
              return (
                <View style={styles.card}>
                  <Pressable
                    style={styles.row}
                    disabled={confirm}
                    accessibilityRole={confirm ? "text" : "checkbox"}
                    accessibilityState={confirm ? undefined : { checked }}
                    onPress={() =>
                      setIds((prev) =>
                        checked
                          ? prev.filter((id) => id !== p.id)
                          : [...prev, p.id],
                      )
                    }
                  >
                    <View style={styles.image}>
                      <Piece uri={photo(p, "front")} key={photo(p, "front")} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.copy, { fontFamily: "AurelBold" }]}>
                        {productName(p)}
                      </Text>
                      <Text
                        style={[styles.copy, { color: c.muted, fontSize: 13 }]}
                      >
                        {p.category}
                      </Text>
                    </View>
                    {!confirm && (
                      <View
                        style={[
                          styles.box,
                          checked && { backgroundColor: c.olive },
                        ]}
                      >
                        {checked && <Check color={c.cream} size={16} />}
                      </View>
                    )}
                  </Pressable>
                  {!confirm && group.length > 1 && group[0] === p.id && (
                    <Pressable
                      style={styles.link}
                      accessibilityRole="button"
                      onPress={() =>
                        setIds((prev) =>
                          all
                            ? prev.filter((id) => !group.includes(id))
                            : [...new Set([...prev, ...group])],
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.copy,
                          { color: c.olive, fontFamily: "AurelBold" },
                        ]}
                      >
                        {all ? "Deselect" : "Select"} outfit ({group.length})
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            }}
          />
          {!!error && (
            <Text
              accessibilityRole="alert"
              style={[styles.copy, { color: c.danger }]}
            >
              {error}
            </Text>
          )}
          {confirm && !busy && (
            <Pressable
              accessibilityRole="button"
              style={styles.link}
              onPress={() => {
                setError("");
                setConfirm(false);
              }}
            >
              <Text style={styles.copy}>Change selection</Text>
            </Pressable>
          )}
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.cancel}
              onPress={() => {
                if (!controller.current) close();
              }}
            >
              <Text style={styles.copy}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!ready || busy || !count}
              style={[
                styles.action,
                { backgroundColor: count && ready ? c.danger : c.line },
              ]}
              onPress={() => (confirm ? remove() : setConfirm(true))}
            >
              {busy ? (
                <ActivityIndicator color={c.cream} />
              ) : (
                <Text
                  style={[
                    styles.copy,
                    {
                      color: count && ready ? c.cream : c.muted,
                      fontFamily: "AurelBold",
                      textAlign: "center",
                    },
                  ]}
                >
                  {error
                    ? "Retry delete"
                    : confirm
                      ? entireWardrobe && count > 1
                        ? "Delete all (" + count + ")"
                        : "Delete permanently"
                      : "Delete (" + count + ")"}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
const useLocalStyles = themed((c) =>
  StyleSheet.create({
    overlay: { flex: 1, alignItems: "center", backgroundColor: "#221C17AA" },
    panel: {
      flex: 1,
      width: "100%",
      maxWidth: 480,
      backgroundColor: c.cream,
      paddingHorizontal: 20,
      gap: 12,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    heading: { fontFamily: "AurelSerif", fontSize: 32, flex: 1, color: c.ink },
    copy: {
      fontFamily: "AurelSans",
      fontSize: 15,
      lineHeight: 21,
      color: c.ink,
    },
    card: {
      paddingVertical: 10,
      borderBottomColor: c.line,
      borderBottomWidth: 1,
    },
    icon: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    deleteAll: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      borderRadius: 22,
      minHeight: 44,
      paddingHorizontal: 15,
      backgroundColor: c.surface,
    },
    image: {
      width: 64,
      height: 74,
      backgroundColor: c.surface,
      borderRadius: 10,
      overflow: "hidden",
    },
    box: {
      width: 24,
      height: 24,
      borderWidth: 1,
      borderColor: c.olive,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center",
    },
    link: { alignItems: "center", justifyContent: "center", minHeight: 44 },
    cancel: {
      flex: 1,
      borderColor: c.taupe,
      borderWidth: 1,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 50,
    },
    action: {
      flex: 1.8,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 50,
      padding: 8,
    },
  }),
);
