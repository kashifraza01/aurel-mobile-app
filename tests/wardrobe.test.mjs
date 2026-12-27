import assert from "node:assert/strict";
import test from "node:test";
import { filterProducts, lookProducts } from "../src/wardrobe/products.ts";

test("each look preserves its own garment and accessory order and skips deleted pieces", () => {
  const shirt = { id: "one:1" };
  const bag = { id: "one:2" };
  const dress = { id: "two:1" };
  const closet = [shirt, bag, dress];
  assert.deepEqual(lookProducts(closet, [bag.id, "deleted", shirt.id]), [
    bag,
    shirt,
  ]);
  assert.deepEqual(lookProducts(closet, [dress.id]), [dress]);
  assert.deepEqual(lookProducts(closet, ["deleted"]), []);
});

const pieces = [
  { category: "fine_jewellery", name: "Gold hoop", color: "Gold" },
  { category: "Other", name: "crossbody_bag", color: "Black" },
  { category: "footwear", name: "High tops", color: "White" },
  { category: "Tops", name: "Tie-front blouse", color: "Blue" },
  { category: "Other", name: "Tie dye tee", color: "Orange" },
];

test("accessories match by category or item name without misclassifying garments", () => {
  assert.deepEqual(filterProducts(pieces, true, "", false), pieces.slice(0, 3));
  assert.deepEqual(filterProducts(pieces, false, "", false), pieces.slice(3));
});

test("accessory searches match item color and respect the selected section", () => {
  assert.deepEqual(filterProducts(pieces, true, " black ", true), [pieces[1]]);
  assert.deepEqual(filterProducts(pieces, false, " black ", true), []);
});
