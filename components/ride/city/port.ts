import * as THREE from "three";
import { sub, type Frame } from "../kit";
import { at, KEPT, type District } from "./kit";

/**
 * The container port on the right shore, seen from the rail across the water.
 * From the water back: a ship at the quay, a row of tall cranes that load it, the
 * apron the trucks drive on, the yard with its stacks and gantries, and a goods
 * train behind. Sheds, tanks and the office stand at the far end.
 *
 * Everything is on one patch with x and z the same as on the map, and y measured
 * up from the water. A unit is close to a meter, so a box is 12.2 long, 2.5 wide
 * and 2.6 high, as real ones are.
 */

/** Where the quay stops and the ships' water starts, and how high the quay is. The shore next to it is 3 high, and the extra keeps the two from flickering where they meet. */
const [EDGE, QUAY] = [146, 3.2];
/** The near and far end of the ground. The first 38 units lie under the way up to a bridge, so nothing tall stands there. */
const [NEAR, FAR] = [-122, -380];
/** One container: how long, how wide, how high. */
const [LONG, WIDE, HIGH] = [12.2, 2.5, 2.6];
/** The height a crane's boom runs at. It clears the ship's bridge. */
const BOOM = 47.5;

export function port(c: District) {
  const { b, roll } = c;
  const pick = (a: number, z: number) => a + (z - a) * roll();
  const F: Frame = sub(at(0, 0), 0, 1, 0);

  /** A plain box, given by the middle of its foot. */
  const put = (f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, tone: number, lit = 0, style = 0, seed = 0) => b.box(f, x, y + h / 2, z, w, h, d, tone, lit, style, seed);
  /** The same, turned over. The kit's boxes have no bottom, so a thing that hangs over your head with something on top of it is built upside down and its open side is hidden. */
  const DOWN: Frame = { o: F.o, x: F.x, y: F.y.clone().negate(), z: F.z.clone().negate() };
  const hung = (x: number, y: number, z: number, w: number, h: number, d: number, tone: number, lit = 0, style = 0, seed = 0) => b.box(DOWN, x, -y - h / 2, -z, w, h, d, tone, lit, style, seed);
  /** A straight bar from one spot to another: legs, braces, cables. */
  const bar = (p: readonly [number, number, number], q: readonly [number, number, number], w: number, d: number, tone: number) => {
    const o = new THREE.Vector3(...p).add(F.o);
    const y = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const long = y.length();
    y.divideScalar(long);
    const x = Math.abs(y.y) > 0.999 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-y.z, 0, y.x).normalize();
    b.box({ o, x, y, z: x.clone().cross(y) }, 0, long / 2, 0, w, long, d, tone, 0, 0, 0);
  };
  /** A box of lit glass, `n` tall panes to a side, lit underneath too. The shader measures a window as 2.4 wide, so the patch is shrunk until `n` of them fill the side. */
  const glass = (x: number, y: number, z: number, w: number, h: number, d: number, n: number, tone: number) => {
    const [i, k] = [w / (2.4 * n), d / (2.4 * n)];
    b.box({ o: new THREE.Vector3(x, F.o.y, z), x: new THREE.Vector3(i, 0, 0), y: DOWN.y, z: new THREE.Vector3(0, 0, -k) }, 0, -y - h / 2, 0, 2.4 * n, h, 2.4 * n, tone, 1, 2, 0.4);
  };
  /** A block of cabins whose windows are smaller and closer set than a tower's: `nx` and `nz` to a side and `ny` rows, on the same shrunk patch. */
  const cabins = (x: number, y: number, z: number, w: number, h: number, d: number, nx: number, nz: number, ny: number, tone: number, lit: number, seed: number) => {
    const [i, j, k] = [w / (2.4 * nx), h / (3.2 * ny), d / (2.4 * nz)];
    b.box({ o: new THREE.Vector3(x, F.o.y + y, z), x: new THREE.Vector3(i, 0, 0), y: new THREE.Vector3(0, j, 0), z: new THREE.Vector3(0, 0, k) }, 0, 1.6 * ny, 0, 2.4 * nx, 3.2 * ny, 2.4 * nz, tone, lit, 1, seed);
  };
  /** A lamp: a pane of light in a thin frame on each side, under a lid. */
  const lamp = (x: number, y: number, z: number, s = 1.2, h = 0.8) => {
    glass(x, y, z, s, h, s, 1, 1.6);
    put(F, x, y + h, z, s + 0.2, 0.14, s + 0.2, 1.2);
  };
  /** A row of tube lamps along a line, `h` high and `d` deep, one to each `gap`. It is one box: the windows the shader draws are the tubes, and the wall between them is what holds them. */
  const tubes = (p: readonly [number, number, number], q: readonly [number, number, number], gap = 1.6, h = 0.16, d = 0.14, tone = 0) => {
    const x = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const long = x.length();
    x.divideScalar(long);
    /* Turned over, so the light shows from below as well. */
    const z = new THREE.Vector3(x.z, 0, -x.x).normalize();
    const y = z.clone().cross(x);
    const k = gap / 2.4;
    const o = new THREE.Vector3(...p).add(F.o).addScaledVector(x, long / 2);
    b.box({ o, x: x.multiplyScalar(k), y, z }, 0, 0, 0, long / k, h, d, tone, 1, 2, 0.62);
  };
  /** A round thing: slabs through one middle. */
  const drum = (x: number, y: number, z: number, r: number, h: number, tone: number, n = 4) => {
    for (let k = 0; k < n; k++) put(sub(F, x, 0, z, (k * Math.PI) / n), 0, y + k * 0.01, 0, r * 2, h, 2 * r * Math.tan(Math.PI / (2 * n)), tone);
  };
  /** Whether a spot is on the port's own ground. The city builds right up to it. */
  const mine = (x: number, z: number) => KEPT.some(([kx, kz, r, who]) => who === "port" && Math.hypot(x - kx, z - kz) < r - 1);

  /** The shade of a container. A few lines own most of them, so shades come back, and no two are quite the same. */
  const LINES = [0.5, 0.7, 0.95, 1.2, 1.6, 2.1, 2.7];
  const shade = () => LINES[Math.floor(roll() * LINES.length)]! + pick(-0.12, 0.12);
  /** One container, or two short ones end to end. A hair of a gap is left all round, which draws the lines between them. */
  const can = (x: number, y: number, z: number, tone = shade(), split = false) => {
    if (split) for (const s of [-1, 1]) put(F, x, y, z + (s * LONG) / 4, WIDE - 0.2, HIGH - 0.14, LONG / 2 - 0.25, s > 0 ? tone : shade());
    else put(F, x, y, z, WIDE - 0.2, HIGH - 0.14, LONG - 0.2, tone);
  };
  /** The ribs pressed into the long side of a stack, and the posts at its two corners. Each runs the whole height of the stack, `h` boxes, so one bar ribs them all. `side` is -1 for the side that faces the water. */
  const ribs = (x: number, y: number, z: number, h: number, side: number, n: number, posts = true) => {
    const face = x + side * (WIDE / 2 - 0.1);
    for (let k = 0; k < n; k++) put(F, face, y + 0.1, z + ((k + 1) / (n + 1) - 0.5) * (LONG - 0.8), 0.12, h * HIGH - 0.34, 0.17, 0);
    if (posts) for (const j of [-1, 1]) put(F, face - side * 0.06, y, z + j * (LONG / 2 - 0.27), 0.3, h * HIGH - 0.1, 0.34, 1.9);
  };

  /** A container built the way a real one is, for the few that hang in the open: `ribbed` says which sides get ribs. It has posts at the corners, rails between them, ribbed sides, and the bars that lock the doors. */
  const fine = (x: number, y: number, z: number, tone: number, ribbed = [-1, 1]) => {
    const [w, h, l] = [WIDE - 0.1, HIGH - 0.06, LONG - 0.1];
    put(F, x, y + 0.1, z, w - 0.3, h - 0.2, l - 0.3, tone - 0.7);
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        put(F, x + (i * (w - 0.24)) / 2, y, z + (j * (l - 0.24)) / 2, 0.24, h, 0.24, tone + 0.3);
        put(F, x + i * 0.42, y + 0.25, z + j * (l / 2 - 0.08), 0.1, h - 0.5, 0.12, tone + 0.8);
      }
      for (const v of [0.02, h - 0.2]) put(F, x + (i * (w - 0.18)) / 2, y + v, z, 0.18, 0.18, l - 0.5, tone + 0.3);
      if (ribbed.includes(i)) for (let k = 0; k < 8; k++) put(F, x + i * (w / 2 - 0.14), y + 0.2, z + ((k + 0.5) / 8 - 0.5) * (l - 0.6), 0.14, h - 0.4, 0.8, tone);
    }
    for (const j of [-1, 1]) put(F, x, y + h - 0.2, z + j * (l / 2 - 0.09), w - 0.5, 0.18, 0.18, tone + 0.3);
  };

  /* ---------- The quay. ---------- */

  const mid = (NEAR + FAR) / 2;
  const len = NEAR - FAR;
  put(F, (EDGE + 227) / 2, -1, mid, 227 - EDGE, QUAY + 1, len, 0.02);
  /* The coping, the shadow under it, and the two rails the cranes run on. */
  put(F, EDGE + 0.6, QUAY - 0.7, mid, 2, 1, len + 0.6, 1.5);
  for (const x of [150, 168]) put(F, x, QUAY, mid - 18, 0.5, 0.24, len - 40, 1.2);
  /* Lamps under the coping light the face of the wall and lie down on the water. */
  tubes([EDGE - 0.3, QUAY - 0.95, NEAR - 2], [EDGE - 0.3, QUAY - 0.95, FAR + 12], 3, 0.18, 0.4, 0.4);
  /* Rubber fenders hang down the face, and bollards stand over them. */
  for (let z = NEAR - 6; z > FAR; z -= 11) {
    put(F, EDGE - 0.9, -0.5, z, 1.2, 2.9, 2.2, -0.6);
    put(F, EDGE + 0.7, QUAY + 0.3, z + 5.5, 0.8, 1, 0.8, -0.3);
  }
  /* Lanes painted on the apron. */
  for (const x of [154.5, 163.5]) put(F, x, QUAY - 0.1, -263, 0.24, 0.24, 196, 2.4);
  for (let z = -166; z > -372; z -= 18) put(F, 159, QUAY - 0.1, z, 0.3, 0.26, 8, 2.6);

  /* ---------- The cranes on the quay. ---------- */

  /** A ship to shore crane. `up` is how far its boom is raised, `load` is how far out the trolley is and how high the box under it hangs, `near` whether it gets its small parts. */
  const crane = (z: number, tone: number, up: number, load: [number, number] | null, near = true) => {
    const [front, back, dark] = [150, 168, tone - 2.4];
    /** The height of the beams that tie the legs. The boom passes under them and hangs from them. */
    const tie = BOOM + 3.6;
    const at3 = (x: number, y: number, dz: number) => [x, y, z + dz] as const;
    /* The ground under it is lit from the portal. */
    put(F, 159, QUAY - 0.2, z, 15, 0.26, 13, 1);
    for (const x of [front, back]) {
      /* Wheels in pairs, the beam that rides on them, and two legs. */
      for (const s of [-1, 1]) for (const k of [-1, 1]) put(F, x, QUAY + 0.24, z + s * 8 + k * 1.8, 1.1, 1.4, 2.8, dark);
      bar(at3(x, 5.5, -10.5), at3(x, 5.5, 10.5), 1.1, 1.2, tone);
      for (const s of [-1, 1]) bar(at3(x, 6, s * 8), at3(x, tie + 0.8, s * 8), 1.3, 1.3, tone);
      /* A dark guard round the foot of each leg, for the trucks that come too close. */
      if (near) for (const s of [-1, 1]) put(F, x, 6.1, z + s * 8, 1.46, 1.5, 1.46, dark);
      bar(at3(x, tie, -8.9), at3(x, tie, 8.9), 1.3, 1.4, tone + 0.1);
    }
    bar(at3(back, 18, -8), at3(back, 18, 8), 1, 1.4, tone);
    for (const s of [-8, 8]) {
      /* Each side is a portal the trucks drive through, with a cross of braces above it and lamps under it. */
      bar(at3(front, 18, s), at3(back, 18, s), 0.8, 1.1, tone);
      tubes(at3(front + 0.8, 17.37, s), at3(back - 0.8, 17.37, s), 1.6, 0.16, 0.16, tone - 0.5);
      /* Plates stiffen the beam. A walkway runs along its outer side, with a rail on posts. */
      const out = z + s * 1.08;
      for (const x of [154.5, 163.5]) put(F, x, 17.42, z + s, 0.16, 1.16, 1.1, tone - 0.7);
      if (near) {
        put(F, 159, 18.56, out, 16.6, 0.14, 1.5, tone - 1.2);
        put(F, 159, 19.72, out + s * 0.08, 16.6, 0.12, 0.12, tone + 0.3);
        for (const x of [153.5, 159, 164.5]) put(F, x, 18.66, out + s * 0.08, 0.12, 1.1, 0.12, tone + 0.3);
      }
      bar(at3(front, 19, s), at3(back, tie - 1, s), 0.6, 0.6, tone - 0.4);
      bar(at3(back, 19, s), at3(front, tie - 1, s + 0.1), 0.6, 0.6, tone - 0.4);
      bar(at3(front, tie, s), at3(back, tie, s), 1, 1.2, tone);
    }
    /* Stairs go up the outer face of the back leg, one flight each way. The first starts on the quay, and each landing is a plate fixed to the leg. The far crane is too far off for them to show. */
    for (let k = 0; k < (near ? 6 : 0); k++) {
      const [y, s] = [5 + k * 7, k % 2 ? 1 : -1];
      bar(k ? at3(back + 1.3, y, 8 - s * 2.4) : at3(back + 1.3, QUAY, 11.7), at3(back + 1.3, y + 7, 8 + s * 2.4), 0.8, 0.2, dark + 0.6);
      put(F, back + 1.2, y + 7, z + 8 + s * 2.2, 1.2, 0.18, 3.4, tone);
      /* A handrail on the open side, on a post at each landing. */
      bar(k ? at3(back + 1.7, y + 1.3, 8 - s * 2.4) : at3(back + 1.7, QUAY + 1.3, 11.7), at3(back + 1.7, y + 8.3, 8 + s * 2.4), 0.14, 0.14, tone + 0.3);
      put(F, back + 1.7, y + 7, z + 8 + s * 2.4, 0.14, 1.4, 0.14, tone + 0.3);
    }
    if (near) put(F, back + 1.7, QUAY, z + 11.7, 0.14, 1.4, 0.14, tone + 0.3);

    /* The boom: two trusses with ties between, from over the yard to the hinge, and on from there out over the ship. */
    const hinge = front - 3;
    const reach = hinge - 124.8;
    const [cos, sin] = [Math.cos(up), Math.sin(up)];
    /** A spot on the outer boom, `k` out from the hinge and `v` over it. */
    const on = (k: number, v: number, dz: number) => at3(hinge - cos * k + sin * v, BOOM + sin * k + cos * v, dz);
    /** The same for the part that never moves, `k` in from its end over the yard. */
    const still = (k: number, v: number, dz: number) => at3(184 - k, BOOM + v, dz);
    for (const s of [-3, 3]) {
      for (const [spot, long, n] of [[still, 184 - hinge, 9], [on, reach, 6]] as const) {
        bar(spot(0.1, 0, s), spot(long, 0, s), 0.7, 0.8, tone + 0.2);
        bar(spot(0.1, 2.6, s), spot(long, 2.6, s), 0.5, 0.5, tone + 0.2);
        /* The web of the truss zigzags between the two chords. */
        for (let k = 0; k < n; k++) bar(spot(0.3 + (k * (long - 0.6)) / n, k % 2 ? 2.6 : 0, s), spot(0.3 + ((k + 1) * (long - 0.6)) / n, k % 2 ? 0 : 2.6, s), 0.34, 0.34, tone - 0.2);
        /* Lamps all the way along the outer face light the walk. */
        tubes(spot(0.6, 0, s * 1.14), spot(long - 0.4, 0, s * 1.14), 1.9, 0.18, 0.16, tone - 0.5);
      }
    }
    for (let x = 183.6; x > hinge; x -= 7.2) bar(at3(x, BOOM, -3), at3(x, BOOM, 3), 0.5, 0.6, tone - 0.1);
    for (let k = 0; k < 4; k++) bar(on(1 + (k * (reach - 1.4)) / 3, 0, -3), on(1 + (k * (reach - 1.4)) / 3, 0, 3), 0.5, 0.6, tone - 0.1);
    /* A lamp at the tip stands on the last tie. */
    lampOn(on(reach - 0.4, 0.28, 0));

    /* The frame over the legs that holds the boom up, and the stays that run from its head. */
    const head = 71;
    for (const s of [-1, 1]) {
      bar(at3(front, tie, s * 8), at3(front + 1.5, head, s * 2.8), 1.1, 1.1, tone);
      bar(at3(back, tie, s * 8), at3(front + 2.4, head - 0.6, s * 2.8), 0.8, 0.8, tone);
      bar(at3(front + 2.4, head - 0.4, s * 2.8), at3(back + 1.6, BOOM + 2.6, s * 3), 0.34, 0.34, tone - 0.3);
      for (const k of [0.5, 0.96]) bar(at3(front + 1, head, s * 2.8), on(reach * k, 2.6, s * 3), 0.34, 0.34, tone - 0.3);
    }
    for (const [k, w] of [[0.3, 6.6], [0.64, 4.8]] as const) bar(at3(front + 1.5 * k, tie + (head - tie) * k, -w), at3(front + 1.5 * k, tie + (head - tie) * k, w), 0.6, 0.6, tone);
    put(F, front + 1.6, head - 0.4, z, 2.6, 1.3, 7.2, tone + 0.2);
    /* A row of lamps on the head marks it from far off. */
    for (const s of [-1, 1]) tubes(at3(front + 1.6 + s * 1.4, head + 0.3, -3.4), at3(front + 1.6 + s * 1.4, head + 0.3, 3.4), 1.36, 0.34, 0.24, tone - 0.5);
    put(F, front + 1.6, head + 0.9, z, 0.24, 3.4, 0.24, dark);
    lampOn(at3(front + 1.6, head + 0.9, 2.4));

    /* The house with the winches in it, on the back of the trusses, and its lit windows. */
    hung(176.4, BOOM + 2.84, z, 13.4, 0.3, 9.6, dark);
    put(F, 176.4, BOOM + 3.1, z, 11.6, 4.6, 7.4, tone + 0.2, 0.7, 1, 0.23);
    put(F, 176.4, BOOM + 7.7, z, 12.2, 0.3, 8, tone - 0.7);
    for (const k of [-3, 3]) put(F, 176.4 + k, BOOM + 8, z, 1.4, 0.8, 2.6, tone);

    /* The trolley, the driver's cab under it, and the box on its cables. A raised crane parks its trolley over the quay. */
    const [tx, hang] = load ?? [front + 9, 33];
    /* An open frame between the girders on four wheels, with the winch house in the middle of it. */
    for (const i of [-2.1, 2.1]) hung(tx + i, BOOM - 1, z, 0.7, 0.6, 7.2, tone - 0.3);
    for (const j of [-1, 1]) {
      hung(tx, BOOM - 1.02, z + j * 2.5, 3.6, 0.5, 0.5, tone - 0.5);
      for (const i of [-2.1, 2.1]) put(F, tx + i, BOOM - 0.45, z + j * 2.5, 1.2, 1.6, 0.42, dark);
    }
    put(F, tx, BOOM - 0.8, z, 3, 2, 3.4, tone + 0.2);
    hung(tx, BOOM - 0.84, z, 3.3, 0.3, 3.7, tone - 0.6);
    /* The cab hangs off the side of the trolley: a steel body with one band of windows round it, and a roof that stands out over them. */
    glass(tx + 4.4, BOOM - 3.1, z, 2.3, 1.15, 2.3, 4, tone - 0.8);
    put(F, tx + 4.4, BOOM - 1.95, z, 2.9, 0.4, 2.9, tone + 0.2);
    hung(tx + 4.4, BOOM - 4.5, z, 2.5, 1.45, 2.5, tone);
    for (const j of [-0.9, 0.9]) put(F, tx + 3.2, BOOM - 1.6, z + j, 2.8, 0.7, 0.3, tone - 0.5);
    for (const i of [-0.9, 0.9]) for (const j of [-2.6, 2.6]) bar([tx + i, hang + 0.8, z + j], [tx + i, BOOM - 0.9, z + j], 0.14, 0.14, dark);
    /* The spreader: a head block, a long frame, and an arm out to each corner of the box. */
    put(F, tx, hang, z, 2.2, 0.8, 6, tone + 0.2);
    if (load) hung(tx, hang - 0.62 - HIGH, z, WIDE - 0.4, 0.2, LONG - 0.5, 0.9);
    put(F, tx, hang - 0.4, z, 1, 0.45, LONG - 0.4, tone - 0.3);
    for (const j of [-1, 1]) put(F, tx, hang - 0.6, z + j * (LONG / 2 - 0.2), WIDE, 0.62, 0.4, tone + 0.2);
    if (load && near) fine(tx, hang - 0.6 - HIGH, z, 1.9);
    else if (load) can(tx, hang - 0.6 - HIGH, z, 1.9, false);
  };
  const lampOn = (p: readonly [number, number, number]) => lamp(p[0], p[1], p[2], 1, 0.9);

  crane(-178, 2.7, 1.24, null);
  crane(-213, 2.85, 0, [137, 34]);
  /* This one holds a box over the open hold, and the next one sets a box down on a truck. */
  crane(-242, 2.65, 0, [138.5, 22]);
  crane(-269.5, 2.85, 0, [156.8, 8.9]);
  crane(-347, 2.8, 0, [129, 38], false);

  /* ---------- The ships. ---------- */

  /** A container ship with its bow to the near end. `x` is its middle, `bow` where its deck starts to narrow, `n` its bays before the bridge, `hold` the bay that is open down to the bottom of the ship. */
  const ship = (x: number, bow: number, beam: number, deck: number, n: number, high: [number, number], hull: number, hold = -1) => {
    const BAY = LONG + 1.4;
    const house = bow - 1 - n * BAY;
    const stern = house - 9.5 - (n > 3 ? BAY + 4 : 4);
    const run = bow - stern;
    const m = (bow + stern) / 2;
    /* Boot stripe, hull, and the pale line of the deck edge. */
    put(F, x, -1, m, beam - 0.5, 2.5, run - 1, -0.6);
    const mouth = bow - 1 - (hold + 0.5) * BAY;
    const [fore, aft] = hold < 0 ? [m, m] : [mouth + LONG / 2, mouth - LONG / 2];
    for (const [a, z] of [[bow, fore], [aft, stern]] as const) {
      put(F, x, 1.5, (a + z) / 2, beam, deck - 1.5, a - z, hull);
      put(F, x, deck, (a + z) / 2, beam + 0.3, 0.5, a - z + (hold < 0 ? 0.1 : 0), hull + 1.5);
    }
    if (hold >= 0) {
      /* The open hold. Both sides of the hull go on past it. Steel guides stand up its ends for the boxes to slide down, and lamps run round under its rim. */
      for (const s of [-1, 1]) {
        put(F, x + s * (beam / 2 - 0.4), 1.5, mouth, 0.8, deck - 1.5, LONG, hull);
        put(F, x + s * (beam / 2 - 0.35), deck, mouth, 1, 1.3, LONG, hull + 1.5);
        tubes([x + s * (beam / 2 - 0.9), deck - 0.4, mouth - 5.8], [x + s * (beam / 2 - 0.9), deck - 0.4, mouth + 5.8], 1.45, 0.18, 0.2, 0.4);
        put(F, x, deck + 0.5, mouth + s * (LONG / 2 + 0.2), beam - 0.6, 0.8, 0.4, hull + 1.5);
        for (let i = 0; i < 6; i++) put(F, x + (i - 2.5) * (WIDE + 0.12), 1.5, mouth + s * (LONG / 2 - 0.12), 0.24, deck - 0.4, 0.24, 2.2);
      }
      /* The stacks inside are at different heights. The crane has set the last box on the tallest, so it stands up out of the hold. */
      const slot = (i: number) => x + (i - 2) * (WIDE + 0.12);
      for (const [i, k, tone] of [[0, 0, 1.6], [2, 0, 0.8], [3, 0, 2.6], [4, 0, 1.2], [4, 1, 0.6]] as const) can(slot(i), 1.5 + k * HIGH, mouth, tone, false);
      fine(slot(2), 1.5 + HIGH, mouth, 2.3, [-1]);
      fine(slot(4), 1.5 + 2 * HIGH, mouth, 1.7, [-1]);
    }
    /* Two thin strakes run the length of the side, proud of the plates. Each side has its own, so none crosses the hold. */
    for (const y of [1.45, deck * 0.62]) for (const s of [-1, 1]) put(F, x + s * (beam / 2 - 0.03), y, m, 0.2, 0.14, run - 0.4, hull + 0.9);
    /* The stern tucks in under the deck. */
    put(F, x, 2.4, stern - 0.8, beam - 1.6, deck - 2.4, 1.6, hull + 0.15);
    /* The bow: steel plates that curve in to the stem from both sides. It is sharp at the water and wide at the deck, in three tiers, and the deck climbs. */
    const long = beam * 1.1;
    const half = (k: number, full: number) => (beam / 2) * Math.max(0, 1 - k ** full);
    const tiers = [[-1, 2.5, 0.72, 1.15, -0.6], [1.5, deck * 0.42, 0.82, 1.4, hull], [1.5 + deck * 0.42, deck * 0.34, 0.92, 1.75, hull + 0.12], [1.5 + deck * 0.76, deck * 0.24 + 1.6, 1, 2.2, hull + 0.24], [deck + 3.1, 0.5, 1.015, 2.2, hull + 1.5]] as const;
    const slices = n > 3 ? 6 : 4;
    for (const [y, h, far, full, tone] of tiers) {
      for (let k = 0; k < slices; k++) {
        const [t, u] = [k / slices, (k + 1) / slices];
        const [w, v, d] = [half(t, full), half(u, full), (long * far) / slices];
        const turn = Math.atan2(v - w, d);
        for (const e of [-1, 1]) put(sub(F, x + (e * (w + v)) / 2, 0, bow + (t + u) * 0.5 * long * far, e * turn), -e * 0.5, y, 0, 1, h, Math.hypot(d, w - v) + 0.15, tone);
      }
    }
    /* The deck inside the plates, in steps too low to see from the side. */
    for (let k = 0; k < slices; k++) put(F, x, deck, bow + ((k + 0.5) / slices) * long, Math.max(0.6, 2 * half((k + 1) / slices, 2.2) - 0.4), 2.4, long / slices + 0.02, 0.5);
    put(F, x, -0.4, bow + long * 0.86, 2, 1.3, 5, -0.4);
    /* Anchors in their pockets, windlass and the foremast. */
    for (const s of [-1, 1]) {
      const ax = x + s * (half(0.6, 2.2) + 0.1);
      put(F, ax - s * 0.3, deck - 1.8, bow + long * 0.6, 1.1, 2.2, 1.7, -0.9);
      put(F, ax + s * 0.3, deck - 1.7, bow + long * 0.6, 0.24, 1.9, 0.26, 1.6);
      put(F, ax + s * 0.3, deck - 1.7, bow + long * 0.6, 0.3, 0.3, 1.4, 1.6);
    }
    for (const s of [-1, 1]) put(F, x + s * beam * 0.18, deck + 2.4, bow + long * 0.3, 1.3, 0.9, 1.7, 1.5);
    put(F, x, deck + 2.4, bow + long * 0.55, 0.6, 9, 0.6, 1.9);
    put(F, x, deck + 10, bow + long * 0.55, 3, 0.4, 0.5, 1.9);
    lamp(x, deck + 11.4, bow + long * 0.55, 1.6);

    /* Boxes on deck. The outer two columns are built one box at a time, and the ones between only as far down as shows. */
    const cols = Math.floor((beam + 0.2) / WIDE);
    const floor = deck + 1.5;
    const bay = (z: number, tall: number, bars = false) => {
      put(F, x, deck + 0.5, z, beam - 0.8, 1, LONG, 0.1);
      for (let i = 0; i < cols; i++) {
        const cx = x + (i - (cols - 1) / 2) * WIDE;
        const h = Math.max(1, tall - (roll() < 0.3 ? 1 : 0) - (roll() < 0.12 ? 1 : 0));
        /* On the foremost stacks the bars that lock the doors show. */
        if (bars) for (const s of [-0.42, 0.42]) put(F, cx + s, floor + 0.2, z + LONG / 2 - 0.05, 0.12, h * HIGH - 0.5, 0.14, 2.6);
        const outer = i === 0 || i === cols - 1;
        const from = outer ? 0 : h - 1;
        if (from) put(F, cx, floor, z, WIDE - 0.1, from * HIGH, LONG - 0.6, shade() * 0.6);
        for (let k = from; k < h; k++) can(cx, floor + k * HIGH, z);
        /* Ribs on the two sides, more on the one that faces the water, and the line where each pair of doors meets. */
        if (outer && (n > 3 || !i)) ribs(cx, floor, z, h, i ? 1 : -1, i ? 5 : n > 3 ? 9 : 6);
        if (outer && !bars) put(F, cx, floor + 0.2, z + LONG / 2 - 0.05, 0.16, h * HIGH - 0.5, 0.14, -0.4);
      }
    };
    /** The steel walkway across the ship between two bays, from which the boxes are tied down. */
    const lash = (z: number) => {
      for (const s of [-1, 1]) put(F, x + s * (beam / 2 - 0.4), deck + 0.5, z, 0.6, HIGH * 3, 0.7, 1.7);
      for (const k of [1, 2, 3]) put(F, x, deck + 0.4 + k * HIGH, z, beam - 0.3, 0.35, 0.8, 1.3);
    };
    for (let k = 0; k < n; k++) {
      /* Lowest at the bow, so the bridge can see over them. */
      const tall = Math.round(high[0] + ((high[1] - high[0]) * Math.min(k, 3)) / 3 - (roll() < 0.35 ? 1 : 0));
      if (k !== hold) bay(bow - 1 - (k + 0.5) * BAY, Math.max(2, tall), n > 3 && k === 0);
      if (k) lash(bow - 1 - k * BAY);
    }
    if (n > 3) bay(stern + 1.4 + LONG / 2, high[1] - 2);

    /* The bridge house: a white block of cabins, ledges round it, and the bridge across the top with a wing out each side. */
    const hz = house - 4.8;
    const roofY = floor + high[1] * HIGH + (n > 3 ? 3 : 4);
    const w = beam - 2;
    /** Rows of cabin windows, and how far apart. A ledge runs between each third row. */
    const rows = Math.round((roofY - deck - 0.5) / 2);
    const row = (roofY - deck - 0.5) / rows;
    cabins(x, deck + 0.5, hz, w, roofY - deck - 0.5, 7.6, Math.round(w / 1.15), 7, rows, 2.3, 0.3, 0.31);
    for (let k = 3; k < rows; k += 3) put(F, x, deck + 0.35 + k * row, hz, w + 1.6, 0.3, 9, 2.7);
    put(F, x, roofY, hz + 0.4, beam + 0.4, 0.5, 8.6, 2.7);
    put(F, x, roofY + 0.5, hz + 0.4, w - 1, 3.2, 7, 2.2);
    glass(x, roofY + 1.6, hz + 0.4, w - 0.8, 1.5, 7.2, n > 3 ? 9 : 6, 1.2);
    for (const s of [-1, 1]) put(F, x + s * (beam / 2 - 0.6), roofY + 0.5, hz + 2, 1.7, 1.5, 4, 2.5);
    put(F, x, roofY + 3.7, hz + 0.4, w, 0.5, 8, 2.8);
    put(F, x, roofY + 4.2, hz, 1, 5.4, 1, 2);
    put(F, x, roofY + 6.4, hz, 4.4, 0.6, 0.7, 2.4);
    put(F, x, roofY + 8, hz, 2.6, 0.4, 0.6, 2.4);
    drum(x + 3.6, roofY + 4.2, hz + 1, 0.9, 1.7, 2.8, 2);
    /* A lifeboat hangs clear of each side from two arms: a pale hull, pointed at both ends, under a dark cover. */
    for (const s of [-1, 1]) {
      const [lx, ly] = [x + s * (w / 2 + 2.1), deck + 8.2];
      put(F, lx, ly, hz, 1.7, 1.15, 3.4, 3.5);
      for (const j of [-1, 1]) put(sub(F, lx, 0, hz + j * 1.7, Math.PI / 4), 0, ly + 0.12, 0, 1.2, 1.05, 1.2, 3.5);
      put(F, lx, ly + 1.15, hz, 1.2, 0.6, 3.2, 0.3);
      for (const k of [-1.5, 1.5]) bar([x + s * (w / 2 - 0.1), ly + 2.7, hz + k], [lx, ly + 1.84, hz + k], 0.2, 0.3, 1.2);
    }
    /* The engine casing behind, with louvres up its sides, and the funnel on it with a band round it. */
    const [cw, ch] = [w * 0.46, roofY - deck - 5];
    put(F, x, deck + 0.5, hz - 6, cw, ch, 4, 1.5);
    for (let y = 2.4; y < ch - 0.6; y += 1.9) put(F, x, deck + 0.5 + y, hz - 6, cw + 0.5, 0.3, 4.3, y % 3.8 < 2 ? 2.4 : 0.4);
    put(F, x, roofY - 4.5, hz - 6, 4.6, 6, 3.6, 0.1);
    put(F, x, roofY - 1.2, hz - 6, 4.8, 1.6, 3.8, 2.4);
    for (const s of [-1, 1]) put(F, x + s, roofY + 1.5, hz - 6, 0.8, 1.6, 0.8, -0.6);

    /* Mooring lines run from both ends to the quay, and a gangway comes down by the bridge. */
    for (const [a, z] of [[bow + long * 0.6, bow + long + 9], [bow + long * 0.4, bow - 8], [stern + 1, stern - 9], [stern + 1.4, stern + 10]] as const) {
      bar([x + beam * (a > bow ? 0.26 : 0.46), deck + 0.6, a], [EDGE + 0.7, QUAY + 1, z], 0.3, 0.3, 1.2);
    }
    bar([x + beam / 2, deck + 0.4, hz + 5], [EDGE + 2.4, QUAY + 0.3, hz + 12], 1.2, 0.5, 1.8);
  };
  ship(136, -207, 15.4, 8.4, 5, [5, 7], 0.1, 2);
  /* The shore's own wall starts at z = -369, and this one's stern has to stay off it. */
  ship(138, -323, 11, 5, 2, [2, 3], 0.55);

  /* ---------- The apron: trucks, hatch covers, boxes set down. ---------- */

  /** A yard truck and its trailer, nose to `way`. */
  const truck = (x: number, z: number, way: 1 | -1, full: boolean) => {
    put(F, x, QUAY + 0.9, z, 2, 0.6, 13, -0.4);
    for (const [k, d] of [[-4, 2.4], [3.6, 1], [7.6, 1]] as const) put(F, x, QUAY, z + way * k, 2.3, 1, d, -0.6);
    put(F, x, QUAY + 0.9, z + way * 7.8, 2.4, 2.7, 2.2, 2.2);
    put(F, x, QUAY + 2.1, z + way * 8.95, 1.9, 1, 0.12, -0.6);
    tubes([x - 1.1, QUAY + 1.35, z + way * 8.95], [x + 1.1, QUAY + 1.35, z + way * 8.95], 1.1, 0.34, 0.12, 0.6);
    if (full) can(x, QUAY + 1.5, z - way * 0.3, shade(), false);
  };
  for (const [x, z, way, full] of [[156.8, -269.5, 1, false], [156.8, -198, 1, true], [161.2, -205, -1, true], [161.2, -250, -1, true], [161.2, -289, -1, false], [156.8, -316, 1, true], [161.2, -333, -1, true], [187.3, -286, -1, true]] as const) truck(x, z, way, full);
  /* The lids off the ship's holds, stacked behind the crane that took them. */
  for (const z of [-229, -260]) for (let k = 0; k < 3; k++) put(F, 164.2 + k * 0.1, QUAY + k * 0.9, z, 5.6, 0.9, 11, k % 2 ? 0.9 : 0.6);

  /* ---------- The yard. ---------- */

  /* Four blocks along the shore, two deep, five stacks wide. The lanes between them meet the city's cross streets. */
  const COLS = [179, 200] as const;
  const BLOCKS: [number, number][] = [[-169, 2], [-205, 3], [-257, 3], [-305, 3]];
  for (const cx of COLS) for (const [start, bays] of BLOCKS) {
    const base = pick(2.8, 4.4);
    /** The outward side: the one to the water for the first row of blocks, the one to the railway for the second. */
    const face = cx === COLS[0] ? 0 : 4;
    for (let i = 0; i < bays; i++) for (let j = 0; j < 5; j++) {
      const [x, z] = [cx + (j - 2) * (WIDE + 0.15), start - (i + 0.5) * (LONG + 0.5)];
      if (!mine(x, z)) continue;
      const h = Math.min(5, Math.max(1, Math.round(base + pick(-1.5, 1.2))));
      const same = roll() < 0.3 ? shade() : null;
      /* Off the outward side only the top one shows, or two at the near end of a block. What is under them is one box. */
      const from = j === face ? 0 : Math.max(0, h - (i ? 1 : 2));
      if (from) put(F, x, QUAY, z, WIDE - 0.2, from * HIGH - 0.14, LONG - 0.2, shade() * 0.7);
      for (let k = from; k < h; k++) can(x, QUAY + k * HIGH, z, same === null ? shade() : same + k * 0.05);
      if (j === face) ribs(x, QUAY, z, h, face ? 1 : -1, 5, false);
    }
  }

  /* The ground says what goes where: a pale runway under each gantry's wheels, a road with a painted edge for the trucks between them, and a bed of ballast under the railway. */
  for (const cx of COLS) {
    for (const x of [cx - 8, cx === COLS[0] ? cx + 11.3 : cx + 11.5]) put(F, x, QUAY - 0.2, -256, 1.6, 0.28, 184, 1.9);
    put(F, cx + 8.2, QUAY - 0.2, -256, 3.6, 0.24, 184, 0.6);
    put(F, cx + 6.6, QUAY - 0.2, -256, 0.22, 0.3, 184, 2.8);
    for (let z = -170; z > -345; z -= 23) put(F, cx + 8.2, QUAY - 0.2, z, 0.26, 0.3, 7, 2.4);
  }
  put(F, 214, QUAY - 0.2, -254, 3.6, 0.26, 200, 0.9);

  /** A yard gantry: it straddles a block and a truck lane, on rubber wheels. */
  const gantry = (cx: number, z: number, tx: number, hang: number, full: boolean) => {
    const [l, r, top, tone] = [cx - 8, cx + 11.5, 22, 2.4];
    for (const x of [l, r]) {
      for (const s of [-1, 1]) {
        put(F, x, QUAY, z + s * 4, 1.1, 1.5, 3.1, -0.6);
        bar([x, QUAY + 1.5, z + s * 4], [x, top, z + s * 3.2], 0.9, 1, tone);
      }
      bar([x, QUAY + 2, z - 5.4], [x, QUAY + 2, z + 5.4], 1, 1, tone);
      bar([x, QUAY + 2.4, z - 4], [x, top - 6, z + 3.2], 0.5, 0.5, tone - 0.4);
      bar([x, top - 6, z - 3.4], [x, top - 6, z + 3.4], 0.6, 0.6, tone);
    }
    for (const s of [-1, 1]) {
      bar([l - 1, top, z + s * 3.2], [r + 1, top, z + s * 3.2], 0.8, 1.7, tone + 0.2);
      tubes([l + 0.6, top - 0.6, z + s * 3.7], [r - 0.6, top - 0.6, z + s * 3.67], 1.7, 0.18, 0.16, tone - 0.4);
    }
    put(F, r + 0.2, QUAY + 2.6, z, 2, 2.6, 4, 0.2);
    /* The trolley rides on both girders. The driver's cab hangs from an arm on its side, turned inward when the trolley is out over the truck lane. */
    put(F, cx + tx, top + 0.83, z, 4, 1.5, 6.6, tone + 0.1);
    const side = tx > 5 ? -1 : 1;
    put(F, cx + tx + side * 2.6, top + 0.95, z, 2.6, 0.5, 2, tone - 1);
    put(F, cx + tx + side * 2.8, top - 1.1, z, 0.8, 2.1, 1.5, tone - 1);
    glass(cx + tx + side * 2.8, top - 2.3, z, 1.9, 1.15, 2.1, 3, 1.6);
    hung(cx + tx + side * 2.8, top - 3.6, z, 2.1, 1.35, 2.3, tone);
    put(F, cx + tx + side * 2.8, top - 1.02, z, 2.3, 0.2, 2.5, tone);
    for (const j of [-2.4, 2.4]) bar([cx + tx, hang, z + j], [cx + tx, top + 0.9, z + j], 0.3, 0.3, -0.4);
    put(F, cx + tx, hang - 0.6, z, WIDE - 0.1, 0.7, LONG, 0.4);
    if (full) can(cx + tx, hang - 0.6 - HIGH, z, 0.9, false);
    /* A beam ties the girders together at each end, with a lamp on it. */
    for (const x of [l, r]) {
      bar([x, top, z - 3], [x, top, z + 3], 0.8, 1, tone);
      lamp(x, top + 0.5, z, 1.6);
    }
  };
  gantry(COLS[0], -188, -2.6, 20, true);
  gantry(COLS[0], -236, 8.2, 13, true);
  gantry(COLS[1], -217, 0, 19.6, false);
  gantry(COLS[0], -311, 2.6, 20.4, true);

  /** A reach stacker: a heavy truck with a boom over its cab that lifts boxes from the front. It faces away from the water, in the lane between two blocks. */
  const stacker = (x: number, z: number, long: number, full: boolean) => {
    put(F, x, QUAY + 0.9, z, 7.4, 1.3, 2.8, 1.7);
    for (const [k, w] of [[-2.6, 1.7], [2.6, 2]] as const) for (const s of [-1, 1]) put(F, x + k, QUAY, z + s * 1.5, w, w, 1, -0.6);
    put(F, x - 3.2, QUAY + 2.2, z, 1.9, 1.2, 2.6, 0.2);
    put(F, x - 0.4, QUAY + 2.2, z - 0.9, 1.9, 2, 1, 1.9, 0.9, 3, 0.3);
    put(F, x - 2.9, QUAY + 3.4, z + 0.6, 0.9, 1.6, 0.9, 1.5);
    bar([x - 2.9, QUAY + 4.7, z + 0.6], [x + 5.4, QUAY + 7.4, z + 0.6], 0.9, 0.9, 1.9);
    bar([x + 1.4, QUAY + 2, z + 0.6], [x + 2.6, QUAY + 6.2, z + 0.6], 0.5, 0.5, 0.4);
    put(F, x + 5.4, QUAY + 4.9, z + 0.6, 0.8, 2.5, 0.8, 0.4);
    put(F, x + 5.4, QUAY + 4.4, z, WIDE - 0.1, 0.6, long, 1.4);
    if (full) can(x + 5.4, QUAY + 4.4 - HIGH, z, 0.45, false);
  };
  stacker(179.5, -250, LONG, true);
  stacker(178.5, -300, LONG / 2, false);

  /** A light mast: a tall pole and a ring of floods at its head. */
  const mast = (x: number, z: number) => {
    put(F, x, QUAY - 0.2, z, 6, 0.26, 7, 1.1);
    put(F, x, QUAY, z, 2, 1.4, 2, 0.8);
    put(F, x, QUAY + 1.4, z, 0.8, 17, 0.8, 1.6);
    put(F, x, QUAY + 18.4, z, 0.5, 15.8, 0.5, 1.6);
    put(F, x, 37.1, z, 4.8, 0.3, 4.8, 0.2);
    for (const s of [-1, 1]) {
      tubes([x - 2.3, 36.9, z + s * 2.1], [x + 2.3, 36.9, z + s * 2.1], 1.15, 0.5, 0.4, 1);
      tubes([x + s * 2.1, 36.9, z - 1.8], [x + s * 2.1, 36.9, z + 1.8], 1.2, 0.5, 0.4, 1);
    }
    put(F, x, 37.4, z, 0.4, 2.6, 0.4, 0.4);
  };
  for (const [x, z] of [[172.4, -200.5], [189.5, -249.5], [172.4, -249.5], [172.4, -300], [189.5, -200.5], [189.5, -300]] as const) mast(x, z);

  /* ---------- The goods train along the back of the yard. ---------- */

  const line = 214;
  for (const s of [-0.8, 0.8]) put(F, line + s, QUAY, -254, 0.22, 0.24, 200, 2.4);
  const loco = -168;
  put(F, line, QUAY + 0.5, loco, 2.8, 1.2, 14, -0.4);
  for (const k of [-4.6, 4.6]) put(F, line, QUAY + 0.1, loco + k, 2.1, 0.8, 3.4, -0.7);
  put(F, line, QUAY + 1.7, loco + 1, 2.2, 2.6, 10, 1);
  put(F, line, QUAY + 1.7, loco - 5, 2.8, 3.4, 3, 1.4, 1, 3, 0.1);
  for (let k = 0; k < 11; k++) {
    const z = loco - 15 - k * (LONG + 1.3);
    put(F, line, QUAY + 0.7, z, 2.4, 0.6, LONG + 0.6, -0.4);
    for (const s of [-1, 1]) put(F, line, QUAY + 0.2, z + s * 4.4, 2, 0.5, 2.4, -0.6);
    if (roll() < 0.86) can(line, QUAY + 1.3, z);
  }

  /* Trailers parked nose out against the back fence, and the fence itself. Each stands on its wheels and two legs, or has a cab in front. Past z = -364 the ground is the shore's. */
  for (const y of [0.2, 1.5, 2.8]) put(F, 225.4, QUAY + y, -262.9, 0.12, 0.12, 201.8, 1.4);
  for (let k = 0; k < 24; k++) put(F, 225.4, QUAY, -164 - k * 8.4, 0.24, 3.1, 0.24, 1.6);
  for (let z = -166; z > -360; z -= 4.6) {
    if (roll() < 0.68) continue;
    const cab = roll() < 0.5;
    const [l, long] = [cab ? 218.9 : 217, cab ? 5.8 : 7.7];
    put(F, l + long / 2, QUAY + 1.6, z, long, HIGH - 0.1, 2.3, shade());
    put(F, 220.6, QUAY + 1.05, z, 8, 0.3, 1.5, 0.2);
    put(F, 223, QUAY, z, 2, 1.05, 2, -0.6);
    if (cab) {
      put(F, 217.4, QUAY + 0.6, z, 2, 2.6, 2.2, 2.8);
      put(F, 216.36, QUAY + 2, z, 0.12, 0.9, 1.8, -0.6);
      put(F, 217.4, QUAY, z, 1, 1, 2.26, -0.6);
    } else for (const j of [-0.6, 0.6]) put(F, 218.4, QUAY, z + j, 0.26, 1.2, 0.26, 1.4);
  }

  /* ---------- The far end: the office, sheds, tanks and the gate. ---------- */

  /* The port office, with a glass control room on a shaft over it. */
  put(F, 196, QUAY, -362, 17, 14, 12, 1.1, 0.4, 3, 0.44);
  put(F, 196, QUAY + 14, -362, 18, 0.7, 13, 1.9);
  put(F, 200, QUAY + 14.7, -363, 6, 13, 6, 1.4, 0.2, 2, 0.12);
  put(F, 200, QUAY + 27.7, -363, 10, 0.6, 10, 2.2);
  put(F, 200, QUAY + 28.3, -363, 8.6, 3.2, 8.6, 1.2, 0.95, 3, 0.8);
  put(F, 200, QUAY + 31.5, -363, 10.4, 0.8, 10.4, 2.2);
  put(F, 200, QUAY + 32.3, -363, 0.5, 8, 0.5, 0.6);
  put(F, 191.5, QUAY + 14.7, -361, 4.4, 2.2, 4, 0.7);

  /** A shed with a pitched roof and roll up doors to the water. */
  const shed = (x: number, z: number, w: number, d: number, h: number, tone: number) => {
    put(F, x, QUAY, z, w, h, d, tone);
    for (let k = 0; k < 3; k++) put(F, x, QUAY + h + k, z, w * (1 - k * 0.32) + 0.8, 1, d + 0.8, tone + 0.5 - k * 0.12);
    const n = Math.max(1, Math.round(d / 6));
    for (let k = 0; k < n; k++) {
      const dz = ((k + 0.5) / n - 0.5) * d;
      put(F, x - w / 2 - 0.12, QUAY, z + dz, 0.3, h * 0.66, 3.6, tone - 0.9);
      put(F, x - w / 2 - 0.6, QUAY + h * 0.72, z + dz, 1.4, 0.3, 4.2, tone + 0.7);
    }
  };
  shed(177, -354, 13, 14, 8, 0.8);
  shed(197.8, -347.4, 12, 7, 6, 1.1);

  /* Three tanks in a low wall, with a stair round one and a pipe to the quay. */
  for (const [x, z, r, h] of [[161, -371, 4.6, 10], [171.5, -372, 4.6, 10], [181.5, -372.5, 4, 13]] as const) {
    drum(x, QUAY, z, r, h, 1.5, 6);
    drum(x, QUAY + h, z, r * 0.4, 0.8, 1.9, 3);
    drum(x, QUAY + h * 0.62, z, r + 0.15, 0.5, 0.6, 6);
    put(F, x - r * 0.7, QUAY, z + r * 0.85, 0.8, h + 1.4, 0.5, -0.2);
    /* Its own branch off the pipe, with a valve on it. */
    put(F, x, QUAY + 0.2, (z + r - 0.8 - 365.6) / 2, 0.6, 0.8, -365.6 - (z + r - 0.8), 1.2);
    put(F, x, QUAY, -366.5, 1.1, 1.7, 0.6, -0.2);
  }
  put(F, 170.85, QUAY, -365.6, 30.6, 1.3, 0.6, 1.2);
  put(F, 155.6, QUAY, -371.5, 0.6, 1.25, 11.4, 1.2);
  bar([156, QUAY + 0.7, -368.5], [EDGE + 1.6, QUAY + 0.7, -368.5], 0.6, 0.6, 1.4);

  /* The gate: a long roof over four lanes, a booth at each, and the gate house beside it. */
  for (let k = 0; k < 5; k++) {
    const x = 171 + k * 7;
    put(F, x, QUAY, -160, 0.9, 6.4, 0.9, 0.9);
    if (k < 4) put(F, x + 1.6, QUAY, -160, 2, 3, 3, 1.8, 0.9, 3, 0.3 + k);
  }
  put(F, 185, QUAY + 6.4, -160, 32, 1.1, 7, 2);
  for (let k = 0; k < 4; k++) lamp(174.5 + k * 7, QUAY + 7.5, -160, 1.8);
  put(F, 162, QUAY, -161, 8, 7, 6, 1, 0.6, 3, 0.9);
  put(F, 162, QUAY + 7, -161, 9, 0.6, 7, 1.9);
}
