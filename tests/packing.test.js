import { test } from "node:test";
import assert from "node:assert/strict";
import { MOST_PIECES, SIZES, TRUCK, countVolume, packTruck } from "../src/packing.js";
import { EMPTY_MOVE, ITEMS, exampleMove } from "../src/request.js";

const pack = (items) => packTruck({ ...EMPTY_MOVE, items });

// Checks with its own arithmetic that nothing sticks out, overlaps or floats.
function checkLoad({ placed, length }) {
  const inside = (value, most) => assert.ok(value <= most + 0.001, `${value} is more than ${most}`);
  for (const box of placed) {
    assert.ok(box.x >= 0 && box.y >= 0 && box.z >= 0);
    inside(box.x + box.length, length);
    inside(box.y + box.height, TRUCK.height);
    inside(box.z + box.width, TRUCK.width);
    const apart = (other) =>
      box.x + box.length <= other.x || other.x + other.length <= box.x ||
      box.y + box.height <= other.y || other.y + other.height <= box.y ||
      box.z + box.width <= other.z || other.z + other.width <= box.z;
    assert.ok(placed.every((other) => other === box || apart(other)), `${box.key} is inside another thing`);
    if (box.y > 0) {
      assert.ok(placed.some((other) => Math.abs(other.y + other.height - box.y) < 0.03 && SIZES[other.id].carries), `${box.key} floats`);
    }
  }
}

test("every kind of thing has a size", () => {
  assert.deepEqual(Object.keys(SIZES).sort(), ITEMS.map((item) => item.id).sort());
});

test("the volume is the sum of the sizes", () => {
  // Two cartons with sides of 45 cm and a wardrobe of 1.2 by 1.9 by 0.6 m.
  assert.equal(countVolume({ items: { carton: "2", wardrobe: "1" } }).toFixed(3), "1.550");
  assert.equal(countVolume(EMPTY_MOVE), 0);
});

test("the example fits into one truck and nothing overlaps or floats", () => {
  const load = packTruck(exampleMove());
  assert.equal(load.placed.length, 18);
  assert.equal(load.trucks, 1);
  checkLoad(load);
});

test("random loads are packed without a fault, and nothing gets lost", () => {
  let seed = 7;
  const random = (most) => { seed = (seed * 16807) % 2147483647; return seed % most; };
  for (let round = 0; round < 60; round += 1) {
    const items = Object.fromEntries(ITEMS.map(({ id }) => [id, String(random(id === "carton" ? 30 : 3))]));
    const load = pack(items);
    const pieces = Object.values(items).reduce((sum, count) => sum + Number(count), 0);
    checkLoad(load);
    assert.ok(load.trucks > 1 ? load.placed.length < pieces : load.placed.length === pieces);
  }
});

test("the truck grows with the load, and a second one comes when it is full", () => {
  assert.equal(pack({}).trucks, 0);
  assert.equal(pack({ carton: "1" }).length, TRUCK.shortest);
  assert.ok(pack({ wardrobe: "12" }).length > pack({ wardrobe: "4" }).length);
  assert.equal(pack({ car: "1" }).trucks, 1);
  assert.equal(pack({ car: "3" }).trucks, 3);
});

test("a number that makes no sense for one home still gets an answer", () => {
  const load = pack({ carton: "999", chair: "999" });
  assert.ok(load.placed.length > 0 && load.placed.length < MOST_PIECES);
  assert.equal(load.trucks, null);
});
