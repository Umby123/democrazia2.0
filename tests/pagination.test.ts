import test from "node:test";
import assert from "node:assert/strict";
import { buildPages } from "../shared/pagination";

test("short pagination lists every page", () => {
  assert.deepEqual(buildPages(1, 5), [1, 2, 3, 4, 5]);
});

test("pagination adds ellipsis around a middle page", () => {
  assert.deepEqual(buildPages(5, 10), [1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
});

test("pagination clamps out-of-range current pages", () => {
  assert.deepEqual(buildPages(99, 10), [1, "ellipsis", 9, 10]);
  assert.deepEqual(buildPages(-3, 10), [1, 2, "ellipsis", 10]);
});

test("pagination tolerates invalid totals", () => {
  assert.deepEqual(buildPages(4, 0), [1]);
  assert.deepEqual(buildPages(4, Number.NaN), [1]);
});
