import assert from "node:assert/strict";
import test from "node:test";
import { styleAction } from "../src/style-me/action.ts";

const action = (changes) =>
  styleAction({
    ready: true,
    loading: false,
    busy: false,
    short: false,
    closetError: false,
    stale: false,
    results: false,
    selected: 0,
    updating: false,
    occasion: "Work",
    ...changes,
  });

test("loading and styling keep a visible label", () => {
  for (const state of [{ ready: false }, { loading: true }, { busy: true }]) {
    assert.equal(action(state).kind, "wait");
    assert.ok(action(state).label.length);
  }
});

test("retry and closet actions take priority over old selection", () => {
  const results = { results: true, selected: 1, stale: true };
  assert.equal(action({ ...results, closetError: true }).kind, "retry");
  assert.equal(action({ ...results, short: true }).kind, "closet");
  assert.equal(action(results).kind, "suggest");
});

test("confirmation reflects the selected count and existing try-on", () => {
  assert.equal(action({}).label, "Style me for Work");
  assert.equal(action({ results: true }).kind, "select");
  assert.equal(
    action({ results: true, selected: 1 }).label,
    "Add 1 look to try-on",
  );
  assert.equal(
    action({ results: true, selected: 2, updating: true }).label,
    "Update try-on with 2 looks",
  );
});
