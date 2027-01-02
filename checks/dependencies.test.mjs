import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);

test("Expo can fingerprint the Android project with the resolved glob matcher", async () => {
  const fromExpo = createRequire(require.resolve("expo/package.json"));
  const { createFingerprintAsync } = fromExpo("@expo/fingerprint");
  const result = await createFingerprintAsync(process.cwd(), { platforms: ["android"] });
  assert.ok(result.hash && result.sources.length > 0);
});

test("SVG selectors work on a mobile-style node tree", () => {
  const fromSvg = createRequire(require.resolve("react-native-svg/package.json"));
  const select = fromSvg("css-select").default;
  const group = { tag: "g", props: {}, children: [] };
  const path = { tag: "path", props: { class: "ink" }, parent: group, children: [] };
  const circle = { tag: "circle", props: { id: "spot" }, parent: group, children: [] };
  group.children.push(path, circle);

  // This fixture has a single root. No duplicate subtrees need to be removed.
  const adapter = {
    isTag: node => typeof node?.tag === "string",
    getAttributeValue: (node, key) => node.props[key],
    hasAttrib: (node, key) => Object.hasOwn(node.props, key),
    getName: node => node.tag,
    getText: () => "",
    getChildren: node => node.children,
    getParent: node => node.parent ?? null,
    getSiblings: node => node.parent?.children ?? [node],
    removeSubsets: nodes => nodes,
  };
  const find = query => select(query, group, { xmlMode: true, adapter });
  assert.deepEqual(find("g > path.ink"), [path]);
  assert.deepEqual(find('path + circle[id="spot"]'), [circle]);
  assert.deepEqual(find("circle:nth-child(2)"), [circle]);
  assert.deepEqual(find("circle + path"), []);
});
