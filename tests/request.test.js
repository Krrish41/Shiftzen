import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_MOVE, findGap, writeRequest } from "../src/request.js";

const move = {
  ...EMPTY_MOVE,
  name: "Zoë",
  from: " Indiranagar, Bangalore ",
  fromFloor: "3",
  to: "Kothrud, Pune",
  date: "2028-02-29",
  items: { bed: "2", fridge: "1", carton: "14", sofa: "0", tv: "" },
  notes: "The stairs are narrow.",
};

test("the message holds the whole move", () => {
  assert.equal(
    writeRequest(move),
    `Hello, please send me a quote for this move.

From: Indiranagar, Bangalore (floor 3, no lift)
To: Kothrud, Pune (ground floor)
Date: 29 February 2028

To move:
- 2 beds
- 1 fridge
- 14 cartons

Please note: The stairs are narrow.

Please give the price of each of these, or write that it is included: transport, packing, loading and unloading, insurance, GST.
Please also tell me what could still be added to the price on the day.

Zoë`,
  );
});

test("a lift is named only above the ground floor", () => {
  const text = writeRequest({ ...move, fromLift: true, toLift: true });

  assert.match(text, /Bangalore \(floor 3, with a lift\)/);
  assert.match(text, /Pune \(ground floor\)/);
});

test("the first gap is named, from top to bottom", () => {
  assert.equal(findGap(EMPTY_MOVE).field, "from");
  assert.equal(findGap({ ...move, to: "  " }).field, "to");
  assert.equal(findGap({ ...move, date: "" }).field, "date");
  assert.equal(findGap({ ...move, items: { sofa: "0", bed: "-2" }, notes: "" }).field, "item-bed");
  assert.equal(findGap(move), null);
});

test("a move with only a note is complete and has no empty list", () => {
  const piano = { ...move, items: {}, notes: "One grand piano" };

  assert.equal(findGap(piano), null);
  assert.doesNotMatch(writeRequest(piano), /To move:/);
});
