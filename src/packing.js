import { ITEMS, countOf } from "./request.js";

// The inside of the truck in metres. It is as long as the load needs, in steps of half a metre.
export const TRUCK = { width: 2.1, height: 2.1, shortest: 2.5, longest: 6 };
// More pieces than this are counted, but no longer placed one by one.
export const MOST_PIECES = 250;

// Typical sizes in metres: length, height, width. A mattress stands on its edge.
// "carries" means that other things may stand on top. Large things are loaded first.
export const SIZES = {
  car: { size: [3.8, 1.5, 1.7] },
  wardrobe: { size: [1.2, 1.9, 0.6] },
  fridge: { size: [0.65, 1.65, 0.65] },
  mattress: { size: [1.9, 1.5, 0.2] },
  sofa: { size: [1.9, 0.85, 0.85] },
  bed: { size: [1.95, 0.5, 1.5], carries: true },
  bike: { size: [1.85, 1.1, 0.7] },
  table: { size: [1.5, 0.75, 0.9], carries: true },
  desk: { size: [1.2, 0.75, 0.6], carries: true },
  washer: { size: [0.6, 0.85, 0.6], carries: true },
  tv: { size: [1.1, 0.7, 0.2] },
  ac: { size: [0.9, 0.3, 0.25] },
  chair: { size: [0.45, 0.9, 0.45] },
  carton: { size: [0.45, 0.45, 0.45], carries: true },
};
const ORDER = Object.keys(SIZES);
const GAP = 0.02;

const volumeOf = (id) => SIZES[id].size.reduce((product, side) => product * side, 1);

export function countVolume(move) {
  return ITEMS.reduce((sum, { id }) => sum + countOf(move, id) * volumeOf(id), 0);
}

export function listPieces(move) {
  return ORDER.flatMap((id) => Array.from({ length: countOf(move, id) }, (_, i) => ({ key: `${id}-${i + 1}`, id })));
}

const overlap = (a, aSize, b, bSize) => Math.min(a + aSize, b + bSize) - Math.max(a, b);

const touches = (a, b) =>
  overlap(a.x, a.length, b.x, b.length) > 0.001 &&
  overlap(a.y, a.height, b.y, b.height) > 0.001 &&
  overlap(a.z, a.width, b.z, b.width) > 0.001;

// A thing may stand on others if they carry at least three quarters of it.
function isCarried(box, placed) {
  if (box.y < 0.001) return true;
  let carried = 0;
  for (const below of placed) {
    if (Math.abs(below.y + below.height + GAP - box.y) > 0.005) continue;
    const area = Math.max(0, overlap(box.x, box.length, below.x, below.length)) * Math.max(0, overlap(box.z, box.width, below.z, below.width));
    if (area > 0 && !SIZES[below.id].carries) return false;
    carried += area;
  }
  return carried >= box.length * box.width * 0.75;
}

// Tries every corner that the things before it have left, and takes the one nearest to the cab.
function findPlace(piece, placed, corners) {
  const [long, height, wide] = SIZES[piece.id].size;
  let best = null;
  let bestScore = Infinity;
  for (const [length, width] of [[long, wide], [wide, long]]) {
    for (const [x, y, z] of corners) {
      if (x + length > TRUCK.longest || y + height > TRUCK.height || z + width > TRUCK.width) continue;
      const score = x + length + y * 0.12 + z * 0.02;
      if (score >= bestScore) continue;
      const box = { ...piece, x, y, z, length, height, width };
      if (placed.some((other) => touches(box, other)) || !isCarried(box, placed)) continue;
      best = box;
      bestScore = score;
    }
  }
  return best;
}

function fillTruck(pieces) {
  const placed = [];
  const left = [];
  const corners = [[0, 0, 0]];
  const isFull = new Set();
  for (const piece of pieces) {
    const box = isFull.has(piece.id) ? null : findPlace(piece, placed, corners);
    if (!box) {
      isFull.add(piece.id);
      left.push(piece);
      continue;
    }
    placed.push(box);
    const { x, y, z, length, height, width } = box;
    corners.push([x + length + GAP, y, z], [x + length + GAP, 0, z], [x + length + GAP, 0, 0]);
    corners.push([x, y, z + width + GAP], [x, 0, z + width + GAP]);
    if (SIZES[box.id].carries) corners.push([x, y + height + GAP, z]);
  }
  return { placed, left };
}

// The first truck is drawn, the others are only counted.
export function packTruck(move) {
  const pieces = listPieces(move);
  const volume = countVolume(move);
  if (pieces.length > MOST_PIECES) return { placed: fillTruck(pieces.slice(0, 80)).placed, length: TRUCK.longest, volume, trucks: null };
  const first = fillTruck(pieces);
  let trucks = pieces.length ? 1 : 0;
  for (let { left } = first; left.length; trucks += 1) ({ left } = fillTruck(left));
  const used = Math.max(0, ...first.placed.map((box) => box.x + box.length));
  return { placed: first.placed, length: Math.max(TRUCK.shortest, Math.ceil(used * 2) / 2), used, volume, trucks };
}
