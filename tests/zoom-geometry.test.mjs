import assert from "node:assert/strict";
import test from "node:test";
import { fitImage, zoomAt } from "../src/zoom-geometry.ts";

const view = { width: 360, height: 560 };
const origin = { x: 0, y: 0, scale: 1 };
const image = fitImage(view, { width: 900, height: 1400 });

test("zoom keeps the touched pixel under a moving pinch", () => {
  const initial = zoomAt(view, image, origin, 2, 60, -100);
  assert.deepEqual(initial, { x: -60, y: 100, scale: 2 });
  const next = zoomAt(view, image, initial, 3, 60, -100, 20, 10);
  assert.deepEqual(next, { x: -100, y: 210, scale: 3 });
});

test("pan stays inside the photo, including letterboxed images", () => {
  const wide = fitImage(view, { width: 1800, height: 900 });
  assert.deepEqual(wide, { width: 360, height: 180 });
  assert.deepEqual(zoomAt(view, wide, origin, 2, 0, 0, -500, 400), {
    scale: 2,
    x: -180,
    y: 0,
  });
  const tall = fitImage(view, { width: 350, height: 1400 });
  assert.deepEqual(zoomAt(view, tall, origin, 2, 0, 0, 400, 400), {
    scale: 2,
    x: 0,
    y: 280,
  });
});

test("zoom caps at 5x and resets to the original centered view", () => {
  const enlarged = zoomAt(view, image, origin, 20, -50, 80);
  assert.equal(enlarged.scale, 5);
  assert.deepEqual(zoomAt(view, image, enlarged, 0), origin);
  assert.deepEqual(zoomAt(view, image, origin, 0.5, 50, -80, 100, 500), origin);
});
