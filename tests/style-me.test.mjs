import assert from "node:assert/strict";
import test from "node:test";
import { filterLooks, selectionIds } from "../src/style-me/looks.ts";

const curated = {
  occasion: "Brunch",
  vibe: "Chic",
  looks: [
    ["closet:jacket", "closet:dress", "closet:bag"],
    ["closet:shirt", "closet:trousers", "closet:bag"],
  ],
};

test("the try-on list shows shared accessories once without changing either group", () => {
  const saved = JSON.parse(JSON.stringify(curated));
  assert.deepEqual(selectionIds(["closet:heels", "closet:bag"], saved), [
    "closet:heels", "closet:bag", "closet:jacket", "closet:dress",
    "closet:shirt", "closet:trousers",
  ]);
  assert.deepEqual(saved, curated);
});

test("removing a look keeps independent pieces and shared accessories", () => {
  const remaining = filterLooks(curated, (_, index) => index !== 0);
  assert.deepEqual(remaining.looks, [curated.looks[1]]);
  assert.deepEqual(selectionIds(["closet:jacket"], remaining), [
    "closet:jacket", ...curated.looks[1],
  ]);
  assert.equal(filterLooks(remaining, () => false), undefined);
});

test("deleting a referenced piece never leaves a partial group", () => {
  const drop = (id) => filterLooks(curated, (group) => !group.includes(id));
  assert.deepEqual(drop("closet:shirt").looks, [curated.looks[0]]);
  assert.equal(drop("closet:bag"), undefined);
});
