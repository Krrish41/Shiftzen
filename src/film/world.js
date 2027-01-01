// The street of the old home, the road through the hills, and the street of the new home.
import * as THREE from "three";
import { PAINT as P, ball, box, join, tube } from "./shapes.js";

// Metres from one home to the other in the scene. It says nothing about the real distance.
export const WAY = 150;
export const STOREY = 2.6;
// The home stands at the left behind the truck, so that the name of the city stays free.
const HOME = -7.6;
const HOME_WIDTH = 9.6;
// The names of the cities stand this far back. HOME_EDGE is the right wall of the home: how far right, front, back.
export const NAME_Z = -21;
export const HOME_EDGE = { x: HOME + HOME_WIDTH / 2 + 0.2, front: -7, back: -14.1 };
const MOST_FLOORS = 9;

// A row of numbers that looks random and is the same on every visit.
function createRandom(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}

function buildHouse({ width, floors, depth, wall, trim, door = false, balconies = true }) {
  const solid = [box([width, floors * STOREY, depth], [0, (floors * STOREY) / 2, -depth / 2], wall, 0.04)];
  const panes = [];
  const count = Math.max(2, Math.round(width / 2.2));
  for (let floor = 0; floor < floors; floor += 1) {
    const y = floor * STOREY;
    solid.push(box([width + 0.2, 0.16, 0.3], [0, y + STOREY, 0], trim, 0.02));
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.5) / count - 0.5) * width;
      if (door && floor === 0 && i === count - 1) {
        solid.push(box([1.3, 2.3, 0.12], [x, 1.15, 0.03], P.darkWood, 0.03), box([1.6, 0.14, 0.9], [x, 2.5, 0.4], trim, 0.02));
        continue;
      }
      solid.push(box([1.3, 1.5, 0.1], [x, y + 1.42, 0.02], trim, 0.02));
      panes.push(box([1.08, 1.28, 0.06], [x, y + 1.42, 0.06], "#ffffff", 0));
      solid.push(box([0.06, 1.28, 0.08], [x, y + 1.42, 0.08], trim, 0));
      if (balconies && floor > 0 && i % 2 === 0) {
        solid.push(box([1.9, 0.1, 0.8], [x, y + 0.42, 0.4], trim, 0.02), box([1.9, 0.06, 0.05], [x, y + 1.12, 0.78], P.ink, 0.01));
        for (let bar = -4; bar <= 4; bar += 1) solid.push(box([0.03, 0.68, 0.03], [x + bar * 0.22, y + 0.78, 0.78], P.ink, 0));
        if ((floor + i) % 3 === 0) solid.push(ball(0.24, [x + 0.62, y + 0.78, 0.4], P.green, [1, 1.1, 1], 1), box([0.24, 0.2, 0.24], [x + 0.62, y + 0.56, 0.4], P.vermilion, 0.03));
      }
    }
  }
  const top = floors * STOREY;
  solid.push(box([width + 0.3, 0.55, 0.16], [0, top + 0.3, 0.02], wall, 0.03), box([width + 0.3, 0.55, 0.16], [0, top + 0.3, -depth], wall, 0.03));
  solid.push(tube(0.75, 1.3, [width * 0.24, top + 0.85, -depth * 0.55], P.ink), tube(0.8, 0.1, [width * 0.24, top + 1.52, -depth * 0.55], P.ink));
  return { solid: join(solid), panes: join(panes) };
}

export function createWorld(scene, material) {
  const paneLook = new THREE.MeshStandardMaterial({ color: "#39566b", roughness: 0.25, metalness: 0.1, emissive: "#ffc063", emissiveIntensity: 0 });
  const add = (geometry, look = material, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, look);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const place = (house, x, z) => [house.solid, house.panes].map((geometry, i) => {
    const mesh = add(geometry, i ? paneLook : material, !i);
    mesh.position.set(x, 0, z);
    return mesh;
  });

  // Ground, road and kerbs over the whole way.
  const [from, to] = [-70, WAY + 80];
  const middle = (from + to) / 2;
  const far = to - from;
  const ground = add(new THREE.PlaneGeometry(far, 240), new THREE.MeshStandardMaterial({ color: "#b6a062", roughness: 1 }), false);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(middle, -0.06, -60);
  add(join([box([far, 0.1, 9], [middle, -0.05, 0.6], "#54504e", 0), box([far, 0.02, 0.12], [middle, 0.005, -3.4], P.cream, 0), box([far, 0.02, 0.12], [middle, 0.005, 4.7], P.cream, 0)]), material, false);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.02, 0.14), new THREE.MeshStandardMaterial({ color: P.cream }), 62);
  const spot = new THREE.Object3D();
  for (let i = 0; i < 62; i += 1) { spot.position.set(from + 4 + i * 4.8, 0.012, 1.9); spot.updateMatrix(); dashes.setMatrixAt(i, spot.matrix); }
  dashes.receiveShadow = true;
  scene.add(dashes);
  for (const x of [0, WAY]) add(join([box([74, 0.2, 3.4], [x, 0.05, -5.3], "#d6c3a0", 0.02), box([74, 0.24, 0.2], [x, 0.06, -3.6], P.cream, 0.02)]));

  // The neighbours on both streets.
  const streets = [
    { x: 0, seed: 11, walls: ["#e98d5b", "#7fb5b0", "#f2c879", "#d9695a", "#9fc08a", "#e9b7a0"] },
    { x: WAY, seed: 29, walls: ["#6fa8c9", "#f0cf8a", "#e58b72", "#8cbf9f", "#f3e0bd", "#d98a4a"] },
  ];
  for (const { x, seed, walls } of streets) {
    const random = createRandom(seed);
    for (const direction of [-1, 1]) {
      let at = direction < 0 ? 5.1 - HOME : 5.1 + HOME;
      for (let i = 0; i < 5; i += 1) {
        const width = 6 + Math.round(random() * 3);
        const house = buildHouse({ width, floors: direction < 0 ? 2 + Math.floor(random() * 2) : i > 2 ? 2 : 1, depth: 6, wall: walls[(i * 2 + (direction > 0)) % 6], trim: P.cream });
        place(house, x + direction * (at + width / 2), -7 - random() * 0.8);
        at += width + 0.5 + random();
      }
    }
  }

  // The visitor's own houses. Their height follows the floor in the form.
  const homes = {};
  const styles = { from: { x: HOME, wall: "#f6b73c", trim: "#fff4dc" }, to: { x: WAY + HOME, wall: "#1fa39a", trim: "#fff4dc" } };
  function setFloor(side, floor) {
    const floors = Math.min(MOST_FLOORS, Math.max(0, floor)) + 1;
    if (homes[side]?.floors === floors) return;
    homes[side]?.meshes.forEach((mesh) => { scene.remove(mesh); mesh.geometry.dispose(); });
    const { x, wall, trim } = styles[side];
    homes[side] = { floors, meshes: place(buildHouse({ width: HOME_WIDTH, floors, depth: 7, wall, trim, door: true }), x, -7) };
  }
  // Where things come out of the house, or go in.
  const windowOf = (side) => new THREE.Vector3(styles[side].x + 3.6, (homes[side].floors - 1) * STOREY + 0.6, -7.2);

  // Trees, poles and milestones along the road.
  const random = createRandom(5);
  const tree = join([
    tube(0.17, 1.9, [0, 0.95, 0], P.darkWood, { end: 0.1, sides: 8 }), ball(1.15, [0, 2.7, 0], "#4c9c58", [1, 0.9, 1], 3),
    ball(0.8, [0.75, 2.3, 0.2], "#3f8f4c", [1, 0.85, 1], 3), ball(0.75, [-0.7, 2.4, -0.1], "#5aab62", [1, 0.85, 1], 3),
  ]);
  const spots = [];
  for (let i = 0; i < 46; i += 1) spots.push([36 + (i / 46) * (WAY - 72) + random() * 2, -6 - random() * 22, 0.8 + random() * 0.9]);
  for (const x of [0, WAY]) for (const [far2, near] of [[-15, -4.6], [11.5, -4.6], [-26, -4.6], [25, -4.6]]) spots.push([x + far2, near, 0.75]);
  const trees = new THREE.InstancedMesh(tree, material, spots.length);
  spots.forEach(([x, z, size], i) => { spot.position.set(x, 0, z); spot.scale.setScalar(size); spot.rotation.y = random() * 6; spot.updateMatrix(); trees.setMatrixAt(i, spot.matrix); });
  spot.scale.setScalar(1);
  spot.rotation.y = 0;
  trees.castShadow = trees.receiveShadow = true;
  scene.add(trees);

  // The other side of the road, which only the camera behind the truck sees. Elsewhere it would stand in front of the picture.
  const otherSide = new THREE.InstancedMesh(tree, material, 26);
  for (let i = 0; i < 26; i += 1) {
    spot.position.set(50 + i * 5.2 + random() * 3, 0, 9 + random() * 20);
    spot.scale.setScalar(0.8 + random());
    spot.rotation.y = random() * 6;
    spot.updateMatrix();
    otherSide.setMatrixAt(i, spot.matrix);
  }
  spot.scale.setScalar(1);
  spot.rotation.y = 0;
  otherSide.castShadow = otherSide.receiveShadow = true;
  otherSide.visible = false;
  scene.add(otherSide);

  const pole = join([tube(0.09, 6.4, [0, 3.2, 0], "#6b6259", { sides: 8 }), box([0.1, 0.1, 1.7], [0, 5.9, 0], "#6b6259", 0.01), box([0.1, 0.1, 1.3], [0, 5.3, 0], "#6b6259", 0.01)]);
  const poles = new THREE.InstancedMesh(pole, material, 9);
  for (let i = 0; i < 9; i += 1) { spot.position.set(38 + i * 9.4, 0, -4.7); spot.updateMatrix(); poles.setMatrixAt(i, spot.matrix); }
  poles.castShadow = true;
  scene.add(poles);

  const stone = join([box([0.55, 0.75, 0.3], [0, 0.37, 0], "#fbf3e0", 0.08), box([0.56, 0.3, 0.31], [0, 0.72, 0], P.marigold, 0.1)]);
  for (let i = 0; i < 5; i += 1) add(stone).position.set(44 + i * 15.5, 0, 5.6);

  // A tea stall that is open at night.
  const stall = add(join([
    box([4.2, 0.14, 2.6], [0, 2.7, 0], P.vermilion, 0.03), box([4.2, 0.3, 0.05], [0, 2.55, 1.3], P.marigold, 0.02), box([4, 2.6, 0.1], [0, 1.3, -1.2], P.teal, 0.02),
    ...[-2, 2].map((x) => box([0.1, 2.7, 0.1], [x, 1.35, 1.2], P.darkWood, 0.02)), box([2.6, 0.95, 0.6], [0.3, 0.47, 0.4], P.blue, 0.04),
    tube(0.16, 0.24, [0.9, 1.07, 0.4], P.steel), tube(0.12, 0.2, [0.4, 1.05, 0.4], P.steel), ...[-1.3, -0.6].map((x) => tube(0.2, 0.45, [x, 0.22, 1.7], P.vermilion)),
  ]));
  stall.position.set(WAY * 0.52, 0, -6.4);
  const bulb = add(ball(0.13, [0, 0, 0], "#ffffff"), new THREE.MeshBasicMaterial({ color: "#ffe2a0" }), false);
  bulb.position.set(WAY * 0.52, 2.35, -5.8);
  const stallLight = new THREE.PointLight("#ffb44d", 0, 16, 1.6);
  stallLight.position.set(WAY * 0.52, 2.2, -5.2);
  scene.add(stallLight);

  // Hills in two rows.
  const hill = new THREE.IcosahedronGeometry(1, 3);
  for (const [z, high, color, count, wide] of [[-62, 13, "#7c9a58", 17, 24], [-96, 24, "#6d8f86", 13, 34]]) {
    const hills = new THREE.InstancedMesh(hill, new THREE.MeshStandardMaterial({ color, roughness: 1 }), count);
    for (let i = 0; i < count; i += 1) {
      spot.position.set(from - 10 + (i / (count - 1)) * (far + 20), -3, z - random() * 8);
      spot.scale.set(wide * (0.8 + random() * 0.5), high * (0.55 + random() * 0.6), 12);
      spot.updateMatrix();
      hills.setMatrixAt(i, spot.matrix);
    }
    scene.add(hills);
  }
  spot.scale.setScalar(1);

  // The names of both cities stand over the roofs, several sheets thick.
  const letters = {};
  function setCity(side, city) {
    if (letters[side]?.city === city) return;
    if (letters[side]) {
      const { group, texture } = letters[side];
      scene.remove(group);
      texture.dispose();
      group.children[0].geometry.dispose();
      for (const sheet of group.children) sheet.material.dispose();
    }
    const canvas = Object.assign(document.createElement("canvas"), { width: 2048, height: 512 });
    const c = canvas.getContext("2d");
    c.font = '800 400px "Baloo 2 Variable"';
    const wide = Math.max(1, c.measureText(city).width);
    const size = Math.min(400, (400 * 1320) / wide);
    c.font = `800 ${size}px "Baloo 2 Variable"`;
    c.textAlign = "center";
    c.fillStyle = "#ffffff";
    c.fillText(city, 1024, 400);
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    const group = new THREE.Group();
    const sheet = new THREE.PlaneGeometry(26, 6.5);
    for (let i = 0; i < 9; i += 1) {
      const isFront = i === 8;
      const mesh = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ alphaMap: texture, alphaTest: 0.5, alphaToCoverage: true, color: isFront ? "#fffaf0" : P.vermilion, toneMapped: false }));
      mesh.position.set(i * -0.045, i * 0.03, i * 0.11);
      group.add(mesh);
    }
    scene.add(group);
    letters[side] = { city, group, texture, width: (Math.min(wide, 1320) / 2048) * 26 };
  }
  // How far to the side, how high and how large the names stand, by the shape of the screen.
  const nameSpots = { wide: [5.9, 6.9, 1], low: [6.2, 6.6, 0.85], upright: [0.7, 4.9, 0.45] };
  let nameSpot = nameSpots.wide;
  // Keeps a name between the wall of the home and the edge of the screen: it moves to the left first, then it shrinks.
  function fitName(side, [left, right]) {
    if (!letters[side]) return;
    const { group, width } = letters[side];
    const [middle, y, most] = nameSpot;
    const size = Math.min(most, Math.max(0.1, right - left) / width);
    const half = (width * size) / 2;
    const x = Math.max(left + half, Math.min(middle, right - half));
    // The letters keep their line when they get smaller.
    group.position.set((side === "from" ? 0 : WAY) + x, y - 1.83 * (most - size), NAME_Z);
    group.scale.setScalar(size);
  }

  return {
    setFloor, setCity, windowOf,
    // Behind the truck the names of the cities would be seen from their thin side.
    setBehind(isBehind) {
      otherSide.visible = isBehind;
      for (const { group } of Object.values(letters)) group.visible = !isBehind;
    },
    setShape(shape) { nameSpot = nameSpots[shape]; }, fitName,
    setNight(share) { paneLook.emissiveIntensity = share * 1.5; stallLight.intensity = share * 60; bulb.visible = share > 0.05; },
  };
}
