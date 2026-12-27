export type Curated = {
  occasion: string;
  vibe: string;
  looks: string[][];
};

export function selectionIds(manual: string[], curated?: Curated) {
  return [...new Set([...manual, ...(curated?.looks.flat() ?? [])])];
}

export function filterLooks(
  curated: Curated | undefined,
  keep: (ids: string[], index: number) => boolean,
) {
  if (!curated) return;
  const looks = curated.looks.filter(keep);
  return looks.length ? { ...curated, looks } : undefined;
}
