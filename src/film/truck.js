// A painted Indian truck. The side towards the visitor opens upwards, and the body is as long as the load needs.
import * as THREE from "three";
import { TRUCK } from "../packing.js";
import { PAINT as P, ball, box, join, tube } from "./shapes.js";

export const FLOOR = 1.05;
const { width: WIDE, height: HIGH } = TRUCK;
const WALL = 0.07;

function flower(c, x, y, size, petals, heart) {
  c.fillStyle = petals;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    c.beginPath();
    c.ellipse(x + Math.cos(angle) * size * 0.6, y + Math.sin(angle) * size * 0.6, size * 0.46, size * 0.26, angle, 0, 7);
    c.fill();
  }
  c.fillStyle = heart;
  c.beginPath();
  c.arc(x, y, size * 0.32, 0, 7);
  c.fill();
}

function makeTexture(width, height, draw) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function zigzag(c, x, y, long, size, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  for (let at = 0; at < long; at += size) { c.lineTo(x + at + size / 2, y + size * 0.8); c.lineTo(x + at + size, y); }
  c.fill();
}

const paintSide = (c, w, h) => {
  c.fillStyle = P.marigold;
  c.fillRect(0, 0, w, h);
  c.fillStyle = P.vermilion;
  c.fillRect(0, 0, w, 44);
  c.fillRect(0, h - 44, w, 44);
  zigzag(c, 0, 44, w, 48, P.vermilion);
  c.save();
  c.translate(0, h);
  c.scale(1, -1);
  zigzag(c, 0, 44, w, 48, P.vermilion);
  c.restore();
  for (let x = 24; x < w; x += 48) for (const y of [22, h - 22]) { c.fillStyle = P.cream; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
  c.font = '800 250px "Baloo 2 Variable"';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.fillStyle = P.vermilion;
  c.fillText("ShiftZen", w / 2 + 9, h / 2 + 31);
  c.strokeStyle = P.cream;
  c.lineWidth = 16;
  c.strokeText("ShiftZen", w / 2, h / 2 + 22);
  c.fillStyle = P.blue;
  c.fillText("ShiftZen", w / 2, h / 2 + 22);
  for (const x of [105, w - 105]) flower(c, x, h / 2, 74, P.pink, P.green);
};

const paintBack = (c, w, h) => {
  c.fillStyle = P.blue;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = P.marigold;
  c.lineWidth = 22;
  c.strokeRect(24, 24, w - 48, h - 48);
  c.fillStyle = P.cream;
  c.textAlign = "center";
  c.font = '800 104px "Baloo 2 Variable"';
  ["HORN", "OK", "PLEASE"].forEach((word, i) => c.fillText(word, w / 2, 170 + i * 112));
  for (const x of [90, w - 90]) for (const y of [90, h - 90]) flower(c, x, y, 38, P.pink, P.marigold);
};

export function createTruck(material) {
  const truck = new THREE.Group();
  const body = new THREE.Group();
  truck.add(body);
  const add = (geometry, parent = body, look = material) => {
    const mesh = new THREE.Mesh(geometry, look);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // The cab, looking to the right. The load begins at x = 0 and goes to the left.
  const side = (z) => [
    box([1.0, 0.62, 0.04], [1.02, 2.33, z * 1.06], P.glass, 0.03), box([0.05, 0.85, 0.05], [0.42, 2.3, z * 1.08], P.cream, 0.01),
    box([1.02, 0.07, 0.06], [1.02, 1.95, z * 1.08], P.cream, 0.02), box([0.16, 0.05, 0.07], [0.68, 1.75, z * 1.09], P.steel, 0.02),
    box([1.5, 0.12, 0.05], [0.98, 1.22, z * 1.07], P.marigold, 0.02), box([0.05, 0.36, 0.2], [1.98, 2.35, z * 1.25], P.ink, 0.03),
    ball(0.13, [1.0, 1.56, z * 1.06], P.marigold, [1, 1, 0.3]), ball(0.08, [1.0, 1.56, z * 1.09], P.blue, [1, 1, 0.3]),
  ];
  add(join([
    box([1.75, 1.15, 2.12], [1.02, 1.4, 0], P.vermilion, 0.12), box([1.6, 0.95, 2.06], [0.94, 2.3, 0], P.vermilion, 0.16),
    box([0.05, 0.66, 1.78], [1.75, 2.34, 0], P.glass, 0.03), ...side(1), ...side(-1),
    // The painted board over the windscreen and the garland below it.
    box([0.5, 0.36, 2.2], [1.72, 2.9, 0], P.marigold, 0.08), box([0.05, 0.16, 1.9], [1.98, 2.9, 0], P.blue, 0.02),
    ...Array.from({ length: 11 }, (_, i) => ball(0.075, [1.86, 2.62 - Math.sin((i / 10) * Math.PI) * 0.16, -0.9 + i * 0.18], i % 2 ? P.marigold : "#f28a1c", [1, 1, 1], 1)),
    box([0.06, 0.5, 1.5], [1.9, 1.5, 0], P.ink, 0.03), ...[0, 1, 2, 3].map((i) => box([0.05, 0.045, 1.42], [1.94, 1.33 + i * 0.115, 0], P.steel, 0.01)),
    box([0.22, 0.26, 2.24], [1.98, 0.98, 0], P.cream, 0.05), ...[-0.8, -0.4, 0, 0.4, 0.8].map((z) => box([0.03, 0.2, 0.18], [2.1, 0.98, z], P.vermilion, 0.01)),
    box([1.4, 0.3, 1.5], [0.7, 0.8, 0], P.ink, 0.04), box([0.55, 0.12, 0.3], [1.0, 0.75, 1.0], P.steel, 0.03),
  ]));
  const lampLook = new THREE.MeshStandardMaterial({ color: "#fff6da", emissive: "#ffe6a6", emissiveIntensity: 0.4 });
  for (const z of [-0.88, 0.88]) add(tube(0.14, 0.07, [1.93, 1.45, z], "#ffffff", { axis: "x" }), body, lampLook);

  // One unit long each, stretched to the length of the load.
  const long = new THREE.Group();
  body.add(long);
  add(join([
    box([1, 0.1, WIDE + WALL * 2], [-0.5, FLOOR - 0.05, 0], P.darkWood, 0), box([1, 0.16, 0.9], [-0.5, FLOOR - 0.24, 0], P.ink, 0),
    box([1, HIGH + 0.05, WALL], [-0.5, FLOOR + HIGH / 2, -WIDE / 2 - WALL / 2], "#ffd98a", 0), box([1, WALL, WIDE + WALL * 2], [-0.5, FLOOR + HIGH + 0.07, 0], P.marigold, 0),
    box([1, 0.1, 0.05], [-0.5, FLOOR - 0.02, WIDE / 2 + WALL + 0.01], P.blue, 0), box([1, 0.05, 0.08], [-0.5, FLOOR + HIGH + 0.13, WIDE / 2], P.vermilion, 0),
  ]), long);
  add(join([box([WALL, HIGH, WIDE + WALL * 2], [-WALL / 2 + 0.07, FLOOR + HIGH / 2, 0], P.vermilion, 0.01)]));

  const back = new THREE.Group();
  body.add(back);
  add(join([
    box([WALL, HIGH + 0.1, WIDE + WALL * 2], [-WALL / 2, FLOOR + HIGH / 2, 0], P.blue, 0.02), box([0.14, 0.2, 2.2], [-0.05, 0.78, 0], P.cream, 0.03),
    ...[-0.85, 0.85].map((z) => box([0.05, 0.14, 0.22], [-0.13, 0.8, z], P.vermilion, 0.02)),
  ]), back);
  const sign = add(new THREE.PlaneGeometry(WIDE, HIGH - 0.1), back, new THREE.MeshStandardMaterial({ map: makeTexture(512, 512, paintBack), roughness: 0.6 }));
  sign.position.set(-WALL - 0.006, FLOOR + HIGH / 2, 0);
  sign.rotation.y = -Math.PI / 2;

  // The red lamps, with a glow that can still be seen far down the road.
  const tailLook = new THREE.MeshStandardMaterial({ color: "#c8200f", emissive: "#ff2a12", emissiveIntensity: 0.3 });
  const glowLook = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: "#ff3a1c", fog: false,
    map: makeTexture(64, 64, (c, w) => {
      const glow = c.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2);
      glow.addColorStop(0, "rgba(255,255,255,0.9)");
      glow.addColorStop(0.25, "rgba(255,255,255,0.3)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = glow;
      c.fillRect(0, 0, w, w);
    }),
  });
  for (const z of [-0.85, 0.85]) {
    add(tube(0.11, 0.06, [-0.16, 0.8, z], "#ffffff", { axis: "x" }), back, tailLook);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), glowLook);
    glow.position.set(-0.22, 0.8, z);
    glow.rotation.y = -Math.PI / 2;
    back.add(glow);
  }

  // The wing: a painted side that turns up around the edge of the roof.
  const wing = new THREE.Group();
  wing.position.set(0, FLOOR + HIGH + 0.05, WIDE / 2 + WALL / 2);
  body.add(wing);
  const panel = add(box([1, HIGH + 0.02, WALL], [-0.5, -HIGH / 2 - 0.01, 0], P.marigold, 0), wing);
  const paintLook = new THREE.MeshStandardMaterial({ map: makeTexture(1280, 640, paintSide), roughness: 0.55 });
  const painted = add(new THREE.PlaneGeometry(1, HIGH), wing, paintLook);
  painted.position.set(-0.5, -HIGH / 2, WALL / 2 + 0.008);

  const wheelShape = join([
    tube(0.46, 0.3, [0, 0, 0], P.rubber, { axis: "z", sides: 28 }), tube(0.27, 0.32, [0, 0, 0], P.vermilion, { axis: "z" }), tube(0.11, 0.36, [0, 0, 0], P.marigold, { axis: "z" }),
    ...Array.from({ length: 6 }, (_, i) => tube(0.035, 0.335, [Math.cos(i * 1.047) * 0.19, Math.sin(i * 1.047) * 0.19, 0], P.cream, { axis: "z", sides: 8 })),
  ]);
  const wheels = [[1.05, 0.95], [1.05, -0.95], [0, 0.95], [0, -0.95], [0, 0.95], [0, -0.95]].map(([x, z]) => {
    const wheel = add(wheelShape, truck);
    wheel.position.set(x, 0.46, z);
    return wheel;
  });

  // Light on the road in front of the lamps.
  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 6),
    new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: "#ffdf9c",
      map: makeTexture(256, 128, (c, w, h) => {
        for (const y of [0.36, 0.64]) {
          const glow = c.createRadialGradient(20, h * y, 2, 60, h * y, 190);
          glow.addColorStop(0, "rgba(255,255,255,0.75)");
          glow.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = glow;
          c.beginPath();
          c.moveTo(0, h * y - 6);
          c.lineTo(w, h * (y - 0.36));
          c.lineTo(w, h * (y + 0.36));
          c.lineTo(0, h * y + 6);
          c.fill();
        }
      }),
    }),
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(7.4, 0.03, 0);
  truck.add(beam);

  const load = new THREE.Group();
  body.add(load);

  return {
    group: truck,
    load,
    setLength(length) {
      long.scale.x = length;
      panel.scale.x = length;
      painted.scale.x = length;
      painted.position.x = -length / 2;
      back.position.x = -length;
      wheels.slice(2).forEach((wheel, i) => { wheel.position.x = -length + (i < 2 ? 0.62 : 1.62); wheel.visible = i < 2 || length > 4.2; });
    },
    // 1 is open, 0 is closed.
    setOpen(share) { wing.rotation.x = -share * 1.92; },
    roll(distance) { for (const wheel of wheels) wheel.rotation.z = -distance / 0.46; },
    setLamps(share) {
      lampLook.emissiveIntensity = 0.4 + share * 5;
      beam.material.opacity = share * 0.85;
      tailLook.emissiveIntensity = 0.3 + share * 3;
      glowLook.opacity = share * 0.8;
    },
    setSway(down, tilt) { body.position.y = down; body.rotation.z = tilt; },
  };
}
