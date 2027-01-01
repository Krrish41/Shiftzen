// The picture behind the page: a truck that packs itself, and the way to the new home. Scrolling drives it.
import * as THREE from "three";
import { thing } from "./shapes.js";
import { FLOOR, createTruck } from "./truck.js";
import { SIZES, TRUCK } from "../packing.js";
import { HOME_EDGE, NAME_Z, WAY, createWorld } from "./world.js";

const clamp = (value, from = 0, to = 1) => Math.min(to, Math.max(from, value));
const ease = (value, from, to) => { const x = clamp((value - from) / (to - from)); return x * x * (3 - 2 * x); };
// Where the truck drives away behind the questions, in metres along the road.
const AWAY = { start: 46, end: 150 };
const FLIGHT = 1.15; // seconds from the window to the place in the truck

// The day on the way: late afternoon, dusk, night, dawn, morning.
const DAY = [
  { at: 0, top: "#2f93d6", low: "#ffe9bd", sun: "#ffdca6", power: 3.7, fill: 1.35, height: 0.62, side: -0.75 },
  { at: 0.24, top: "#2f6ba6", low: "#ffb070", sun: "#ffb87c", power: 2.9, fill: 1.25, height: 0.3, side: -1 },
  { at: 0.42, top: "#081226", low: "#2b5276", sun: "#b9d0f5", power: 1.7, fill: 1.0, height: 0.75, side: 0.4 },
  { at: 0.66, top: "#0a162c", low: "#2f5a80", sun: "#b9d0f5", power: 1.7, fill: 1.0, height: 0.75, side: 0.5 },
  { at: 0.84, top: "#3b7cb0", low: "#ffcb9a", sun: "#ffc68c", power: 2.9, fill: 1.2, height: 0.32, side: 0.9 },
  { at: 1, top: "#3fa4e0", low: "#dff3f7", sun: "#fff0d2", power: 3.5, fill: 1.3, height: 0.8, side: 0.55 },
].map((hour) => ({ ...hour, top: new THREE.Color(hour.top), low: new THREE.Color(hour.low), sun: new THREE.Color(hour.sun) }));

const SKY = {
  vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform vec3 uTop, uLow, uSun, uSunAt;
    uniform float uStars;
    varying vec3 vWay;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }
    void main() {
      vec3 way = normalize(vWay);
      vec3 color = mix(uLow, uTop, pow(clamp(way.y * 3.0, 0.0, 1.0), 0.72));
      float near = max(dot(way, uSunAt), 0.0);
      color += uSun * (pow(near, 700.0) * 1.4 + pow(near, 18.0) * 0.22) * (1.0 - uStars);
      vec3 cell = floor(way * 150.0);
      float star = step(0.9975, hash(cell)) * smoothstep(0.5, 0.1, length(fract(way * 150.0) - 0.5));
      color += star * uStars * smoothstep(0.05, 0.3, way.y);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
};

export async function createFilm(canvas, { isStill }) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!context) throw new Error("no fast WebGL 2 here");
  const name = context.getParameter(context.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)) throw new Error(`drawn by ${name}`);
  await Promise.all(["800 100px", "400 16px"].map((size) => document.fonts.load(`${size} "Baloo 2 Variable"`)));

  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#ffe1a6", 34, 150);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 320);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0 });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(250, 32, 20), new THREE.ShaderMaterial({
    ...SKY, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunAt: { value: new THREE.Vector3() }, uStars: { value: 0 } },
  }));
  scene.add(sky);
  const fill = new THREE.HemisphereLight("#ffffff", "#a98d5e", 1);
  const sun = new THREE.DirectionalLight("#ffffff", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 2.2;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 17, bottom: -13, near: 1, far: 90 });
  const headlight = new THREE.SpotLight("#ffe0a0", 0, 34, 0.5, 0.7, 1.1);
  scene.add(fill, sun, sun.target, headlight, headlight.target);

  const world = createWorld(scene, material);
  const truck = createTruck(material);
  scene.add(truck.group);

  let width = 0, height = 0, isTall = false, isLow = false;
  const full = Math.min(devicePixelRatio, 1.5);
  let sharpness = full;
  let isMoving = !isStill, isAsked = false, isVisible = true;
  let last = 0, clock = 0;
  let late = 0, calm = 0, patience = 10; // seconds, for the sharpness
  let stops = { from: 1, to: 2, end: 3, away: Infinity, gone: Infinity };
  let seen = null;
  let length = TRUCK.shortest, wantedLength = TRUCK.shortest;
  let bounce = 0, bounceSpeed = 0;
  const pointer = { x: 0, y: 0, seenX: 0, seenY: 0 };
  const pieces = new Map();
  world.setFloor("from", 0);
  world.setFloor("to", 0);

  const placeOf = ({ x, y, z, length: long, width: wide }) =>
    new THREE.Vector3(-(x + long / 2) - 0.03, FLOOR + y, -TRUCK.width / 2 + z + wide / 2);

  // A repacked load: new things fly in from the window, the others move over, and what is not needed flies back.
  function setLoad({ placed, length: next }) {
    wantedLength = next;
    const kept = new Set(placed.map((box) => box.key));
    for (const [key, piece] of pieces) if (!kept.has(key) && !piece.leaving) Object.assign(piece, { leaving: true, start: clock, began: piece.mesh.position.clone() });
    let wait = 0;
    placed.forEach((box, order) => {
      const place = placeOf(box);
      // Things stand along the truck or across it.
      const turn = box.length === SIZES[box.id].size[0] ? 0 : Math.PI / 2;
      let piece = pieces.get(box.key);
      if (piece && !piece.leaving) { Object.assign(piece, { place, turn, order }); return; }
      if (piece) truck.load.remove(piece.mesh);
      const mesh = new THREE.Mesh(thing(box.id), material);
      mesh.castShadow = mesh.receiveShadow = true;
      truck.load.add(mesh);
      piece = { mesh, place, turn, order, start: isMoving ? clock + wait : -1e9, landed: !isMoving };
      mesh.visible = false;
      wait += placed.length > 30 ? 0.03 : 0.1;
      pieces.set(box.key, piece);
    });
    ask();
  }

  // Without motion nothing hangs in the air: everything stands in its place at once.
  function settle() {
    for (const piece of pieces.values()) Object.assign(piece, { start: -1e9, landed: true, hit: undefined });
    bounce = bounceSpeed = 0;
  }

  const fly = new THREE.Vector3();
  const from = new THREE.Vector3();
  // Along an arc: out of the window, over the open side, then into its place.
  function flyTo(mesh, start, end, share, turn, spin) {
    const k = share * share * (3 - 2 * share);
    const high = Math.max(start.y, end.y + 1.2) + 1.1;
    const door = 3.1;
    const a = (1 - k) ** 3, b = 3 * (1 - k) ** 2 * k, c = 3 * (1 - k) * k * k, d = k ** 3;
    fly.set(
      a * start.x + b * start.x + c * end.x + d * end.x,
      a * start.y + b * high + c * (end.y + 0.7) + d * end.y,
      a * start.z + b * (start.z + 5) + c * door + d * end.z,
    );
    mesh.position.copy(fly);
    mesh.rotation.set(Math.sin(k * Math.PI) * 0.5 * spin, turn + (1 - k) * 4.2 * spin, Math.sin(k * Math.PI) * -0.4 * spin);
    mesh.scale.setScalar(clamp(share * 5, 0.05, 1));
  }

  function movePieces(seconds, unload) {
    const total = pieces.size;
    const home = from.copy(world.windowOf(unload > 0 ? "to" : "from")).sub(truck.group.position);
    const share = isMoving ? 1 - Math.exp(-seconds * 7) : 1;
    for (const [key, piece] of pieces) {
      const { mesh, place, turn, order } = piece;
      const spin = order % 2 ? 1 : -1;
      if (piece.leaving) {
        const gone = isMoving ? (clock - piece.start) / (FLIGHT * 0.7) : 1;
        if (gone >= 1) { truck.load.remove(mesh); pieces.delete(key); continue; }
        flyTo(mesh, home, piece.began, 1 - gone, turn, spin);
        continue;
      }
      if (unload > 0) {
        // The last things in are the first out.
        const out = clamp((unload * (total + 5) - (total - 1 - order)) / 5);
        mesh.visible = out < 1;
        if (out > 0) flyTo(mesh, home, place, 1 - out, turn, spin);
        else { mesh.position.copy(place); mesh.rotation.set(0, turn, 0); mesh.scale.setScalar(1); }
        piece.landed = true;
        continue;
      }
      const at = (clock - piece.start) / FLIGHT;
      mesh.visible = at > 0;
      if (at < 0) continue;
      if (at < 1) { flyTo(mesh, home, place, at, turn, spin); continue; }
      if (!piece.landed) { piece.landed = true; piece.hit = clock; bounceSpeed -= 0.22; }
      if (piece.start < 0 || mesh.position.distanceToSquared(place) < 1e-6) mesh.position.copy(place);
      else mesh.position.lerp(place, share);
      // It gives a little when it lands.
      const since = clock - (piece.hit ?? -9);
      const press = since < 0.5 ? Math.sin(since * 13) * Math.exp(-since * 7) * 0.16 : 0;
      mesh.scale.set(1 + press * 0.5, 1 - press, 1 + press * 0.5);
      mesh.rotation.set(0, mesh.rotation.y + (turn - mesh.rotation.y) * share, 0);
    }
  }

  function layOut() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    isTall = height > width;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    isLow = !isTall && height > 600 && (height < 800 || width <= 1250);
    world.setShape(isTall ? "upright" : isLow ? "low" : "wide");
  }

  // Where the camera stands, seen from the middle of the load: position, then the point it looks at, then how far the picture is moved.
  const lerpAll = (a, b, k) => a.map((value, i) => value + (b[i] - value) * k);
  function viewsNow() {
    const views = isTall
      ? { pack: [1.2, 4.6, 27, 0.2, 3.2, 0, 0, 0.285], home: [-1.2, 5.2, 29, -0.4, 4.4, 0, 0, 0.13], road: [9, 3.4, 25, 0.3, 3, 0, 0, -0.02], there: [1.5, 5.2, 29, -0.4, 4.4, 0, 0, 0.13] }
      : { pack: [1.6, 4.4, 21.5, 0.2, 3.7, 0, 0, 0.19], home: [-0.5, 4.2, 23, -0.6, 4.7, 0, -0.03, 0.02], road: [9.5, 2.5, 15.5, 0.2, 2.9, 0, -0.13, 0.05], there: [1.6, 4.4, 23, -0.4, 4.7, 0, 0.03, 0.02] };
    // On a low laptop screen and on a tablet the list takes more of the height, so the truck stands higher and further away.
    if (isLow) { views.pack[2] = 23; views.pack[7] = 0.22; }
    // On a phone held sideways the load list begins further down.
    if (height <= 600 && !isTall) views.pack[7] = 0.03;
    return views;
  }
  // The camera goes back when the truck gets long.
  const stepBack = (long) => 1 + Math.max(0, long - 3.5) * (isTall ? 0.16 : 0.035);
  const middleOf = (long) => 0.9 - long / 2;

  // Where the name of a city can be read in full from every point where the page rests: from the wall of the home to the edge of the screen.
  function roomForName(side, long) {
    const views = viewsNow();
    let [left, right] = [-Infinity, Infinity];
    for (const view of side === "from" ? [views.pack, views.home] : [views.there]) {
      const eye = middleOf(long) + view[0];
      const deep = view[2] * stepBack(long);
      const away = deep - NAME_Z;
      const reach = away * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      const middle = eye + ((view[3] - view[0]) * away) / deep + 2 * reach * view[6];
      const walls = [HOME_EDGE.front, HOME_EDGE.back].map((z) => eye + ((HOME_EDGE.x - eye) * away) / (deep - z));
      left = Math.max(left, middle - reach * 0.92, Math.max(...walls) + 0.35);
      right = Math.min(right, middle + reach * 0.92);
    }
    return [left, right];
  }

  function lookAt(view, long) {
    const views = viewsNow();
    const { home, drive, arrive } = view;
    let now = lerpAll(views.pack, views.home, home);
    now = lerpAll(now, views.road, ease(drive, 0.02, 0.26));
    now = lerpAll(now, views.there, Math.max(ease(drive, 0.76, 0.99), arrive));
    const x = truck.group.position.x + middleOf(long);
    // A narrow picture has no room to give way to the pointer.
    const give = isTall ? 0 : 1;
    camera.position.set(x + now[0] + pointer.seenX * 1.3 * give, now[1] - pointer.seenY * 0.7 * give, now[2] * stepBack(long));
    camera.lookAt(x + now[3], now[4], now[5]);
    camera.setViewOffset(width, height, now[6] * width, now[7] * height, width, height);
    camera.updateMatrixWorld();
  }

  const mixed = { top: new THREE.Color(), low: new THREE.Color(), sun: new THREE.Color() };
  function lightDay(drive) {
    const next = Math.max(1, DAY.findIndex((hour) => hour.at >= drive));
    const [a, b] = [DAY[next - 1], DAY[next]];
    const k = ease(drive, a.at, b.at);
    for (const part of ["top", "low", "sun"]) mixed[part].lerpColors(a[part], b[part], k);
    const at = (part) => a[part] + (b[part] - a[part]) * k;
    const night = ease(drive, 0.28, 0.42) * (1 - ease(drive, 0.68, 0.82));
    const { uTop, uLow, uSun, uSunAt, uStars } = sky.material.uniforms;
    uTop.value.copy(mixed.top);
    uLow.value.copy(mixed.low);
    uSun.value.copy(mixed.sun);
    uStars.value = night;
    uSunAt.value.set(at("side") * 0.55, at("height") * 0.42, -1).normalize();
    scene.fog.color.copy(mixed.low);
    fill.color.copy(mixed.top).lerp(mixed.low, 0.55);
    fill.intensity = at("fill") * 1.35;
    sun.color.copy(mixed.sun);
    sun.intensity = at("power");
    const x = truck.group.position.x - 1;
    sun.target.position.set(x, 1, -2);
    sun.position.set(x + at("side") * 26, 8 + at("height") * 28, 24);
    truck.setLamps(night);
    headlight.intensity = night * 260;
    headlight.position.set(truck.group.position.x + 2, 1.5, 0);
    headlight.target.position.set(truck.group.position.x + 14, 0, -0.6);
    world.setNight(ease(drive, 0.2, 0.36) * (1 - ease(drive, 0.72, 0.84)));
  }

  // The last picture: the truck from behind, which gets smaller while the questions go by.
  function showAway(seconds) {
    const share = clamp((seen - stops.away + 0.4) / Math.max(0.1, stops.gone - stops.away + 0.4));
    const x = AWAY.start + (AWAY.end - AWAY.start) * share ** 1.7;
    truck.group.position.x = x;
    truck.roll(x);
    length += (wantedLength - length) * (isMoving ? 1 - Math.exp(-seconds * 5) : 1);
    truck.setLength(length);
    truck.setOpen(0);
    const shake = isMoving ? 1 : 0;
    truck.setSway(Math.sin(clock * 11 + x * 1.9) * 0.012 * shake, Math.sin(clock * 5 + x) * 0.004 * shake);
    movePieces(seconds, 1);
    lightDay(0.55);
    // The moon stands behind the camera, so that the painted back can be read.
    sun.position.set(x - 24, 20, 14);
    // The questions take the left half, so the whole truck has to fit in the right one.
    const back = isTall ? 13.5 : 12.5 * Math.max(1, 1.95 / camera.aspect);
    const eye = AWAY.start - length - back + share * 9;
    const give = isTall ? 0 : 1;
    camera.position.set(eye + pointer.seenX * 0.3 * give, 2.5 - pointer.seenY * 0.4 * give, (isTall ? 1.2 : 2.2) + pointer.seenX * 0.8 * give);
    camera.lookAt(eye + 60, 1.4, 0);
    if (isTall) camera.setViewOffset(width, height, 0, height * 0.19, width, height);
    else camera.setViewOffset(width, height, width * -0.24, height * 0.02, width, height);
    camera.updateMatrixWorld();
  }

  function show(seconds) {
    const isAway = seen > stops.away - 1.05;
    world.setBehind(isAway);
    scene.fog.far = isAway ? 210 : 150;
    if (isAway) showAway(seconds);
    else showMove(seconds);
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }

  function showMove(seconds) {
    const { from: a, to: b, end } = stops;
    const home = ease(seen, a - 1.35, a - 0.1);
    const drive = clamp((seen - a - 0.3) / Math.max(0.1, b - a - 0.45));
    const unload = clamp((seen - b + 0.02) / Math.max(0.1, end - b));
    const arrive = ease(seen, b - 0.2, b);
    // Slow at both ends, as a loaded truck starts and stops.
    const way = ease(drive, 0.05, 0.97);
    const x = way * WAY;
    const speed = Math.min(1, Math.abs(x - truck.group.position.x) * 3) * (isMoving ? 1 : 0);
    truck.group.position.x = x;
    truck.roll(x);

    length += (wantedLength - length) * (isMoving ? 1 - Math.exp(-seconds * 5) : 1);
    truck.setLength(length);
    truck.setOpen(1 - ease(drive, 0, 0.07) + ease(drive, 0.95, 1));
    if (isMoving) {
      bounceSpeed += (-bounce * 160 - bounceSpeed * 11) * seconds;
      bounce += bounceSpeed * seconds;
    }
    truck.setSway(clamp(bounce, -0.12, 0.1) + Math.sin(x * 1.9) * 0.018 * speed, Math.sin(x * 1.1) * 0.006 * speed);
    movePieces(seconds, unload);
    lightDay(drive);
    lookAt({ home, drive, arrive }, length);
    for (const side of ["from", "to"]) world.fitName(side, roomForName(side, length));
  }

  function setSharpness(next) {
    sharpness = next;
    late = calm = 0;
    renderer.setPixelRatio(sharpness);
    show(0);
  }

  function draw(now) {
    isAsked = false;
    if (!isVisible) return;
    const gap = (now - last) / 1000;
    const real = clamp(gap, 0.001, 0.05);
    last = now;
    if (isMoving) clock += real;
    const goal = scrollY / height;
    seen = seen === null || !isMoving ? goal : seen + (goal - seen) * (1 - Math.exp(-real * 8));
    const share = isMoving ? 1 - Math.exp(-real * 3) : 1;
    pointer.seenX += (pointer.x - pointer.seenX) * share;
    pointer.seenY += (pointer.y - pointer.seenY) * share;
    show(isMoving ? real : 0);

    // A slow computer gets a picture with fewer pixels instead of fewer pictures. Long gaps say nothing about its speed.
    // All this counts seconds and not pictures, so it is the same on a screen with 60 and with 360 pictures a second.
    if (gap < 0.25) {
      const isLate = real > 0.021;
      late = isLate ? late + real : Math.max(0, late - real);
      calm = isLate ? 0 : calm + real;
    }
    if (late > 0.8 && sharpness > 0.6 && isMoving) setSharpness(Math.max(0.6, sharpness * 0.8));
    else if (calm > patience && sharpness < full) {
      // The computer was only busy for a while. If that was wrong, the next try comes much later.
      patience *= 2;
      setSharpness(Math.min(full, sharpness / 0.8));
    }
    if (isMoving) ask();
  }

  function ask() {
    if (isAsked || !isVisible) return;
    isAsked = true;
    requestAnimationFrame(draw);
  }

  const film = {
    setLoad,
    setPlace(side, city, floor) { world.setCity(side, city); world.setFloor(side, floor); ask(); },
    setStops(next) { stops = next; ask(); },
    setMoving(value) { isMoving = value; if (!isMoving) settle(); last = performance.now(); ask(); },
    setVisible(value) {
      // The film does not run through all it has missed behind the message and the quotes.
      if (value && !isVisible) { last = performance.now(); seen = null; }
      isVisible = value;
      ask();
    },
  };

  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !isMoving) return;
    pointer.x = (event.clientX / width) * 2 - 1;
    pointer.y = (event.clientY / height) * 2 - 1;
  }, { passive: true });
  // The browser keeps an older selection if the pointer comes down where nothing can be selected.
  addEventListener("pointerdown", (event) => {
    if (getComputedStyle(event.target).userSelect === "none") getSelection().removeAllRanges();
  }, { passive: true });
  addEventListener("scroll", ask, { passive: true });
  new ResizeObserver(() => {
    if (canvas.clientWidth === width && Math.abs(canvas.clientHeight - height) < 1) return;
    layOut();
    ask();
  }).observe(canvas);

  layOut();
  seen = scrollY / height;
  await renderer.compileAsync(scene, camera);
  const time = () => {
    const start = performance.now();
    show(0);
    context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4));
    return performance.now() - start;
  };
  time();
  if (Math.min(time(), time(), time()) >= 80) throw new Error("the graphics are too slow");
  last = performance.now();
  return film;
}
