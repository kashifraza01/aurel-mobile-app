type State = {
  ready: boolean;
  loading: boolean;
  busy: boolean;
  closetError: boolean;
  short: boolean;
  stale: boolean;
  results: boolean;
  selected: number;
  occasion: string;
  updating: boolean;
};

export function styleAction(state: State) {
  if (state.busy)
    return { kind: "wait", label: "Styling your looks…" } as const;
  if (!state.ready || state.loading)
    return { kind: "wait", label: "Loading your closet…" } as const;
  if (state.closetError)
    return { kind: "retry", label: "Retry loading closet" } as const;
  if (state.short) return { kind: "closet", label: "Open closet" } as const;
  if (state.stale)
    return { kind: "suggest", label: "Refresh suggestions" } as const;
  if (!state.results)
    return {
      kind: "suggest",
      label: "Style me for " + state.occasion,
    } as const;
  if (!state.selected)
    return { kind: "select", label: "Select 1–2 looks" } as const;
  const count = state.selected === 1 ? "1 look" : "2 looks";
  return {
    kind: "confirm",
    label: state.updating
      ? "Update try-on with " + count
      : "Add " + count + " to try-on",
  } as const;
}
