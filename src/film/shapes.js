// Everything in the scene is built from rounded boxes, cylinders and spheres with a colour at each corner.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SIZES } from "../packing.js";

export const PAINT = {
  marigold: "#ffc21a", vermilion: "#e2391b", blue: "#1f56c9", green: "#12885a", cream: "#fff1d0", ink: "#1d1a18",
  steel: "#9aa3ab", rubber: "#23211f", glass: "#24394a", wood: "#a8622d", darkWood: "#6d3b1c", carton: "#d3a066", tape: "#f1dcb2",
  linen: "#f6efe2", teal: "#0f8f97", pink: "#e8567c",
};

function paint(geometry, color) {
  const { r, g, b } = new THREE.Color(color);
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = plain.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colors.set([r, g, b], i * 3);
  plain.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  plain.deleteAttribute("uv");
  return plain;
}

// [length, height, width] around the point [x, y, z].
export function box(size, place, color, radius = 0.03) {
  const round = Math.min(radius, Math.min(...size) / 2.05);
  const geometry = round > 0.004 ? new RoundedBoxGeometry(...size, 2, round) : new THREE.BoxGeometry(...size);
  return paint(geometry.translate(...place), color);
}

export function tube(radius, long, place, color, { axis = "y", end = radius, sides = 20 } = {}) {
  const geometry = new THREE.CylinderGeometry(end, radius, long, sides);
  if (axis === "x") geometry.rotateZ(Math.PI / 2);
  if (axis === "z") geometry.rotateX(Math.PI / 2);
  return paint(geometry.translate(...place), color);
}

export function ball(radius, place, color, [x, y, z] = [1, 1, 1], detail = 2) {
  return paint(new THREE.IcosahedronGeometry(radius, detail).scale(x, y, z).translate(...place), color);
}

export function ring(radius, thick, place, color) {
  return paint(new THREE.TorusGeometry(radius, thick, 10, 28).translate(...place), color);
}

export const join = (parts) => mergeGeometries(parts);

const P = PAINT;
const legs = (long, high, wide, color, thick = 0.06) =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) =>
    box([thick, high, thick], [a * (long / 2 - thick / 2), high / 2, b * (wide / 2 - thick / 2)], color, 0.01));

// Each thing stands on its middle point, as long, high and wide as in SIZES.
const BUILD = {
  bed: ([l, h, w]) => [
    ...legs(l, 0.16, w, P.darkWood, 0.09),
    box([l, 0.12, w], [0, 0.2, 0], P.wood), box([l - 0.14, 0.18, w - 0.08], [0.05, 0.34, 0], P.linen, 0.07),
    box([0.08, h, w], [-l / 2 + 0.04, h / 2, 0], P.wood, 0.04),
    box([1.05, 0.05, w - 0.05], [0.38, 0.43, 0], P.teal, 0.02),
    box([0.36, 0.09, 0.58], [-0.62, 0.45, -0.34], "#ffffff", 0.045), box([0.36, 0.09, 0.58], [-0.62, 0.45, 0.34], "#ffffff", 0.045),
  ],
  mattress: ([l, h, w]) => [
    box([l, h, w], [0, h / 2, 0], P.linen, 0.08),
    ...[-1, 1].map((side) => box([l - 0.1, h - 0.1, 0.01], [0, h / 2, (side * w) / 2], "#9cc4e4", 0.004)),
  ],
  wardrobe: ([l, h, w]) => [
    box([l, h - 0.08, w - 0.03], [0, h / 2 + 0.04, -0.015], P.wood, 0.03), box([l - 0.1, 0.1, w - 0.1], [0, 0.05, 0], P.darkWood, 0.01),
    ...[-1, 1].map((side) => box([l / 2 - 0.05, h - 0.2, 0.03], [(side * l) / 4, h / 2 + 0.04, w / 2 - 0.02], "#c27a3d", 0.012)),
    ...[-1, 1].map((side) => box([0.025, 0.3, 0.04], [side * 0.06, h / 2, w / 2 - 0.01], P.marigold, 0.01)),
  ],
  sofa: ([l, h, w]) => [
    box([l, 0.34, w], [0, 0.26, 0], P.vermilion, 0.09), box([l, h - 0.1, 0.26], [0, h / 2 + 0.05, -w / 2 + 0.13], P.vermilion, 0.1),
    ...[-1, 1].map((side) => box([0.24, 0.52, w], [side * (l / 2 - 0.12), 0.38, 0], P.vermilion, 0.1)),
    ...[-1, 1].map((side) => box([l / 2 - 0.27, 0.18, w - 0.28], [side * (l / 4 - 0.11), 0.48, 0.12], "#f05a3a", 0.07)),
    ...legs(l - 0.1, 0.1, w - 0.1, P.darkWood),
  ],
  table: ([l, h, w]) => [box([l, 0.06, w], [0, h - 0.03, 0], P.wood, 0.02), ...legs(l - 0.08, h - 0.05, w - 0.08, P.darkWood, 0.08)],
  chair: ([l, h, w]) => [
    ...legs(l, 0.44, w, P.darkWood, 0.045), box([l, 0.06, w], [0, 0.45, 0], P.marigold, 0.02),
    ...[-1, 1].map((side) => box([0.045, h - 0.45, 0.045], [-l / 2 + 0.023, h / 2 + 0.225, side * (w / 2 - 0.023)], P.darkWood, 0.01)),
    box([0.04, 0.2, w], [-l / 2 + 0.02, h - 0.12, 0], P.marigold, 0.015),
  ],
  desk: ([l, h, w]) => [
    box([l, 0.05, w], [0, h - 0.025, 0], P.linen, 0.015), box([0.38, h - 0.08, w - 0.06], [l / 2 - 0.22, h / 2, 0], P.blue, 0.02),
    ...[0.18, 0.4, 0.6].map((y) => box([0.3, 0.02, 0.03], [l / 2 - 0.22, y, w / 2 - 0.02], P.cream, 0.008)),
    box([0.05, h - 0.05, w - 0.06], [-l / 2 + 0.05, h / 2 - 0.02, 0], P.steel, 0.01),
  ],
  fridge: ([l, h, w]) => [
    box([l, h, w - 0.04], [0, h / 2, -0.02], "#d7e6ea", 0.05),
    box([l - 0.02, h * 0.62, 0.05], [0, h * 0.32, w / 2 - 0.025], "#eef6f7", 0.02), box([l - 0.02, h * 0.33, 0.05], [0, h * 0.81, w / 2 - 0.025], "#eef6f7", 0.02),
    box([0.03, 0.34, 0.05], [-l / 2 + 0.07, h * 0.48, w / 2 + 0.005], P.steel, 0.012), box([0.03, 0.2, 0.05], [-l / 2 + 0.07, h * 0.76, w / 2 + 0.005], P.steel, 0.012),
  ],
  washer: ([l, h, w]) => [
    box([l, h, w - 0.03], [0, h / 2, -0.015], "#f4f6f7", 0.04), box([l - 0.04, 0.11, 0.03], [0, h - 0.09, w / 2 - 0.02], P.steel, 0.01),
    ring(0.19, 0.03, [0, 0.4, w / 2 - 0.02], P.steel), tube(0.17, 0.02, [0, 0.4, w / 2 - 0.02], P.glass, { axis: "z" }),
  ],
  tv: ([l, h, w]) => [
    box([l, h - 0.08, 0.06], [0, h / 2 + 0.04, 0], P.ink, 0.02), box([l - 0.06, h - 0.15, 0.01], [0, h / 2 + 0.045, 0.031], "#2f6f8f", 0.004),
    box([0.5, 0.03, w], [0, 0.015, 0], P.ink, 0.01), box([0.08, 0.1, 0.05], [0, 0.07, 0], P.ink, 0.01),
  ],
  ac: ([l, h, w]) => [box([l, h, w], [0, h / 2, 0], "#f7f8f8", 0.06), box([l - 0.1, 0.03, 0.02], [0, 0.07, w / 2], P.steel, 0.008)],
  carton: ([l, h, w]) => [
    box([l, h, w], [0, h / 2, 0], P.carton, 0.015), box([l + 0.004, h + 0.004, 0.07], [0, h / 2, 0], P.tape, 0.004),
    box([0.16, 0.1, 0.006], [0.1, h * 0.3, w / 2], P.vermilion, 0.002),
  ],
  bike: ([l, h]) => [
    ...[-1, 1].flatMap((side) => [ring(0.25, 0.055, [side * (l / 2 - 0.31), 0.31, 0], P.rubber), tube(0.1, 0.12, [side * (l / 2 - 0.31), 0.31, 0], P.steel, { axis: "z" })]),
    box([0.75, 0.3, 0.26], [-0.05, 0.5, 0], P.steel, 0.08), box([0.62, 0.26, 0.3], [0.12, 0.78, 0], P.vermilion, 0.12),
    box([0.72, 0.12, 0.28], [-0.46, 0.8, 0], P.ink, 0.05), box([0.07, 0.6, 0.07], [l / 2 - 0.38, 0.64, 0], P.steel, 0.02),
    box([0.06, 0.05, 0.68], [l / 2 - 0.5, h - 0.08, 0], P.ink, 0.02), ball(0.11, [l / 2 - 0.36, 0.9, 0], P.marigold),
  ],
  car: ([l, h, w]) => [
    box([l, 0.55, w], [0, 0.62, 0], P.blue, 0.16), box([l * 0.56, 0.6, w - 0.16], [-0.12, h - 0.34, 0], P.blue, 0.2),
    box([l * 0.5, 0.36, w - 0.12], [-0.12, h - 0.34, 0], P.glass, 0.1), box([l * 0.565, 0.32, w - 0.36], [-0.12, h - 0.34, 0], P.glass, 0.1),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => tube(0.31, 0.2, [a * 1.15, 0.31, b * (w / 2 - 0.12)], P.rubber, { axis: "z" }))),
    ...[-1, 1].map((b) => box([0.05, 0.12, 0.28], [l / 2 - 0.01, 0.68, b * 0.55], P.cream, 0.02)),
  ],
};

const finished = new Map();
export function thing(id) {
  if (!finished.has(id)) finished.set(id, join(BUILD[id](SIZES[id].size)));
  return finished.get(id);
}
