import { test } from "node:test";
import assert from "node:assert/strict";
import { compareQuotes, formatRupees, readAmount } from "../src/quotes.js";

const quote = (id, transport, packing, loading, insurance, gst) =>
  ({ id, mover: "", transport, packing, loading, insurance, gst });

test("extras and GST can make the lower price the higher one", () => {
  // (22,000 + 3,500 + 2,000 + 660) * 1.18 = 33,228.80 and 28,000 * 1.05 = 29,400
  const [a, b] = compareQuotes([
    quote(1, "22,000", "3,500", "2,000", "660", "18"),
    quote(2, "28000", "0", "0", "0", "5"),
  ]);

  assert.equal(a.total, 33229);
  assert.equal(a.isLowest, false);
  assert.equal(b.total, 29400);
  assert.equal(b.isLowest, true);
});

test("a cost that was not named is missing, not free", () => {
  const results = compareQuotes([
    quote(1, "10000", "", "0", "", "0"),
    quote(2, "20000", "0", "0", "0", "0"),
    quote(3, "21000", "0", "0", "0", "0"),
  ]);

  assert.deepEqual(results[0].missing, ["Packing", "Insurance"]);
  assert.deepEqual(results.map((r) => r.isLowest), [false, true, false]);
});

test("one complete quote alone is not called the lowest", () => {
  const results = compareQuotes([quote(1, "10000", "0", "0", "0", "0"), quote(2, "", "", "", "", "")]);

  assert.deepEqual(results.map((r) => r.isLowest), [false, false]);
  assert.equal(results[1].isEmpty, true);
});

test("equal totals are both the lowest", () => {
  const results = compareQuotes([quote(1, "100", "0", "0", "0", "0"), quote(2, "50", "50", "0", "0", "0")]);

  assert.deepEqual(results.map((r) => r.isLowest), [true, true]);
});

test("text that is no amount is marked and gives no total", () => {
  const results = compareQuotes([quote(1, "20k", "0", "-5", "0", "118")]);

  assert.deepEqual(results[0].wrong, ["transport", "loading", "gst"]);
  assert.equal(results[0].total, null);
});

test("amounts are read with Indian commas and written the same way", () => {
  assert.equal(readAmount("1,18,450.50"), 118450.5);
  assert.equal(readAmount(" "), null);
  assert.ok(Number.isNaN(readAmount("1e5")));
  assert.equal(formatRupees(118450), "₹1,18,450");
});
