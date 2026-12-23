import * as THREE from "three";
import { stops, WATER } from "@/lib/ride";

/** What every part of the scene shares: the sky's colors, the light's three steps, and where the marble is. */

export const SUN = new THREE.Vector3(-0.22, 0.13, -1).normalize();
export const sky = {
  uTop: { value: new THREE.Color(stops[0]!.top) },
  uHorizon: { value: new THREE.Color(stops[0]!.horizon) },
  uGlow: { value: new THREE.Color(stops[0]!.accent) },
  uDeep: { value: new THREE.Color(stops[0]!.deep) },
  uSun: { value: SUN },
  uTime: { value: 0 },
  /** The angle a star covers. */
  uPx: { value: 0.003 },
  /** How thick the air is: 1 on the ride, 0 where a place is shown on its own with no distance to fade into. */
  uAir: { value: 1 },
};
export const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), deep: new THREE.Color(s.deep), accent: new THREE.Color(s.accent) }));

/** The color far things fade to. The scene's fog and the screens' own fade both use it. */
export const mist = new THREE.Color();
/** How quickly things fade with distance. */
export const HAZE = 0.013;
/** The same, well above eye level, where the air is clear. */
export const CLEAR = 0.0031;

/** Where the marble is, eased toward where the page has scrolled to. `here` is the stop it rests at, or -1 between stops, and `arrived` is when it got there, in seconds. */
export const rig = { p: 0, here: -1, arrived: 0 };

/** Three steps of light and nothing in between. */
export const TONES = new THREE.DataTexture(new Uint8Array([118, 188, 255]), 3, 1, THREE.RedFormat);
TONES.minFilter = TONES.magFilter = THREE.NearestFilter;
TONES.needsUpdate = true;

export const SKY = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uDeep; uniform vec3 uSun;
  /* An ordered dither, 4 by 4, from the pixel's own position. */
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  /* Blend two colors the way the eye reads them, so a light color does not swamp a dark one. */
  vec3 blend(vec3 a, vec3 b, float k) { return pow(mix(pow(a, vec3(0.4545)), pow(b, vec3(0.4545)), k), vec3(2.2)); }
  uniform float uTime; uniform float uPx; uniform float uAir;
  /* Stars: small points fixed in the sky, blinking slowly. */
  float stars(vec3 d) {
    vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 70.0;
    vec2 cell = floor(a);
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 o = vec2(fract(h * 13.7), fract(h * 91.3)) * 0.6 + 0.2;
    vec2 off = abs(a - cell - o);
    float on = step(0.962, h) * (1.0 - smoothstep(0.5, 1.0, length(off) / (uPx * 70.0 * (0.5 + 0.6 * fract(h * 31.0)))));
    return on * step(0.22, fract(h * 57.0 + uTime * (0.12 + 0.3 * fract(h * 7.0))));
  }
  /* Every few seconds one star falls: a short streak that crosses the sky and is gone. */
  float shoot(vec3 d) {
    float n = floor(uTime / 9.0);
    float s = fract(uTime / 9.0) / 0.07;
    if (s > 1.0) return 0.0;
    float h = fract(sin(n * 91.7) * 43758.5453);
    vec2 a = vec2(atan(d.x, -d.z), d.y);
    vec2 dir = normalize(vec2(h > 0.5 ? 1.0 : -1.0, -0.4));
    vec2 head = vec2(atan(uSun.x, -uSun.z) + (h - 0.5) * 1.1, 0.15 + 0.06 * fract(h * 9.0)) + dir * s * 0.24;
    vec2 rel = a - head;
    float along = dot(rel, -dir);
    float across = abs(rel.x * dir.y - rel.y * dir.x);
    float len = 0.08 * (1.0 - s * 0.5);
    /* Bright at the head, thinning to nothing at the tail. */
    float body = step(0.0, along) * step(along, len) * (1.0 - along / len);
    return body * (1.0 - smoothstep(0.2, 0.5, across / (uPx * body + 0.00001)));
  }
  /* How far up the sky a direction is, from 0 at the horizon to 1 overhead. A grain of noise, finer than the eye can see, keeps the blend from showing steps. */
  float band(vec3 d, vec2 px) {
    float t = pow(smoothstep(-0.01, 0.26, d.y), 0.8);
    return clamp(t + (bayer4(px) - 0.5) / 96.0, 0.0, 1.0);
  }
  /* The color of the water a long way off, by how far below the horizon the eye looks. Right at the horizon the water is the sky's own color, so the two meet in mist and not at a hard line. */
  vec3 offing(float down) { return blend(uHorizon, uDeep, 0.6 * smoothstep(0.0, 0.05, down)); }
  vec3 sky(vec3 d, vec2 px) {
    float q = band(d, px);
    vec3 c = blend(uHorizon, uTop, q);
    float r = 0.1;
    float y = (d.y - uSun.y) / r;
    float gap = step(y, 0.1) * step(fract(y * 3.5), 0.16 + 0.34 * clamp(-y, 0.0, 1.0));
    float disc = step(length(d - uSun), r) * step(0.0, dot(d, uSun)) * (1.0 - gap);
    c = mix(c, uGlow, stars(d) * step(0.45, q) * (1.0 - disc) * 0.85);
    c = mix(c, vec3(1.0), shoot(d) * step(0.0, d.y));
    return mix(c, uGlow, disc);
  }
`;

/**
 * The water, as shader code: the color of the surface at a point `P` on it. It is
 * a mirror of the sky, stirred by low ripples, with glints. The water itself is
 * drawn with it, and so is anything that shows a reflection in the water, which
 * has to know what the water under the reflection looks like.
 */
export const SEA = /* glsl */ `
  vec3 sea(vec3 P, vec2 px) {
    vec3 toEye = cameraPosition - P;
    float d = length(toEye);
    vec3 V = toEye / d;
    /* A mirror, stirred by low ripples that run across the rail. They flatten out with distance, before they could shimmer. */
    vec3 Rf = reflect(-V, vec3(0.0, 1.0, 0.0));
    float calm = 1.0 - smoothstep(0.25, 1.1, fwidth(P.z) * 1.7);
    Rf.x += (sin(P.z * 1.7 + uTime * 1.1) * 0.6 + sin(P.z * 3.9 + P.x * 0.6 - uTime * 0.8) * 0.4) * 0.02 * calm;
    vec3 up = normalize(Rf);
    /* The sun's own reflection is brighter than the sky's: a lit path on the water, not a dull disc. */
    float lit = step(length(up - uSun), 0.1) * step(0.0, dot(up, uSun));
    vec3 c = blend(uDeep, sky(up, px), 0.4 + 0.34 * lit);
    /* Glints: short dashes on the surface that blink on and off. */
    vec2 g = vec2(P.x * 0.3, P.z * 1.2);
    vec2 cell = floor(g);
    float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    vec2 in2 = abs(fract(g) - 0.5);
    float on = step(0.972, h) * step(0.5, fract(h * 37.0 + uTime * 0.3)) * smoothstep(110.0, 24.0, d) * (1.0 - smoothstep(0.3, 0.5, in2.x)) * (1.0 - smoothstep(0.2, 0.45, in2.y));
    c = mix(c, uGlow, on * 0.7);
    /* Far water takes the horizon's color. */
    float f = 1.0 - exp(-d * 0.0034);
    return blend(c, offing(V.y), clamp(f, 0.0, 1.0));
  }
  /* How much of a reflection shows at a point on the water, for a thing that stands h above it: broken into bands that drift, wider apart the further the reflection runs from the thing's foot, and gone in the distance. */
  float mirrored(vec3 P, float h) {
    float d = length(cameraPosition - P);
    float q = h * 0.22 + uTime * 0.16;
    float w = fwidth(q);
    float gap = 0.14 + 0.5 * smoothstep(4.0, 150.0, h);
    float band = mix(step(gap, fract(q)), 1.0 - gap, smoothstep(0.35, 0.9, w));
    return band * 0.62 * exp(-d * 0.0028);
  }
`;

/** How a far thing fades, as shader code: `pos` is where it is in the world. It ends up the color of the sky behind it. */
export const FADE = /* glsl */ `
  vec3 fade(vec3 c, vec3 pos, vec2 px) {
    vec3 to = pos - cameraPosition;
    float d = length(to);
    vec3 dir = to / d;
    /* The mist lies on the water. Whatever stands well above the eye is in thinner air, so far towers rise out of it. */
    float rho = mix(${HAZE.toFixed(5)}, ${CLEAR.toFixed(5)}, smoothstep(10.0, 62.0, pos.y - cameraPosition.y)) * uAir;
    float k = 1.0 - exp(-d * d * rho * rho);
    /* Above the horizon it fades to the band of sky behind it, below to the far water. A far thing takes the horizon as a hard line, as the view behind it does. A near thing is only tinted, so there the line is soft and does not show as a seam. */
    float soft = 0.004 + 0.3 * (1.0 - k) * (1.0 - k);
    vec3 sea = offing(-dir.y);
    vec3 air = blend(uHorizon, uTop, band(vec3(dir.x, max(dir.y, 0.0), dir.z), px));
    vec3 behind = mix(sea, air, smoothstep(-soft, soft, dir.y));
    return mix(c, linearToOutputTexel(vec4(behind, 1.0)).rgb, k);
  }
`;

/** The last step of a material's shader: fade into the sky. For a reflection, fade as the real thing would, then let the water show through. */
const finish = (mirror: boolean) =>
  mirror
    ? `vec3 at = vec3(vFar.x, ${(2 * WATER).toFixed(1)} - vFar.y, vFar.z);
       gl_FragColor.rgb = fade(gl_FragColor.rgb, at, gl_FragCoord.xy);
       vec3 ray = vFar - cameraPosition;
       vec3 P = cameraPosition + ray * ((cameraPosition.y - ${WATER.toFixed(1)}) / max(cameraPosition.y - vFar.y, 0.001));
       gl_FragColor.rgb = mix(linearToOutputTexel(vec4(sea(P, gl_FragCoord.xy), 1.0)).rgb, gl_FragColor.rgb, mirrored(P, at.y - ${WATER.toFixed(1)}));`
    : "gl_FragColor.rgb = fade(gl_FragColor.rgb, vFar, gl_FragCoord.xy);";
/** The first step: nothing is drawn under the water, where the reflections lie. In a reflection it is the other way up: what stood under the water would stand above it, so that is left out. */
const dip = (mirror: boolean) => `#include <clipping_planes_fragment>\nif (vFar.y ${mirror ? ">" : "<"} ${WATER.toFixed(1)}) discard;`;

/**
 * Makes one of three.js's own materials fade into the sky with distance, in place
 * of its flat fog color. Then a far tower melts into the band of sky behind it and
 * the view ahead stays clean.
 */
export function hazed<T extends THREE.Material>(m: T, mirror = false): T {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sky);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFar;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvec4 far4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nfar4 = instanceMatrix * far4;\n#endif\nvFar = (modelMatrix * far4).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vFar;\n${SKY}\n${FADE}\n${mirror ? SEA : ""}`)
      .replace("#include <clipping_planes_fragment>", dip(mirror))
      .replace("#include <fog_fragment>", finish(mirror));
  };
  m.customProgramCacheKey = () => (mirror ? "hazed-mirror" : "hazed");
  return m;
}

/**
 * What a box is made of, drawn in the shader: courses of brick, blocks of stone,
 * cobbles, planks, cracked ice, and glass. Each is laid out from where the point
 * is in the world, so a wall's bricks line up across every box in it. A thin dark
 * line runs along the edges of a box, like a drawn outline. All of it fades out
 * before it gets finer than a pixel.
 */
const SURFACE = /* glsl */ `
  varying vec4 vFace; varying vec2 vMade; varying vec3 vWN;
  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float aa(float edge, float x, float w) { w = max(w, 0.00001); return smoothstep(edge - w, edge + w, x); }
  /* A wall of blocks in running bond. Returns 1 on a block and 0 in a joint. */
  float bond(vec2 p, vec2 size, float joint, out vec2 id, out vec2 f, out float vis) {
    vec2 q = p / size;
    float row = floor(q.y);
    q.x += 0.5 * mod(row, 2.0);
    id = vec2(floor(q.x), row);
    f = fract(q);
    vec2 w = fwidth(p) / size;
    vec2 e = min(f, 1.0 - f);
    vec2 j = 0.5 * joint / size;
    vis = 1.0 - smoothstep(0.3, 0.7, max(w.x, w.y));
    return aa(j.x, e.x, w.x) * aa(j.y, e.y, w.y);
  }
  vec3 surface(vec3 c) {
    float k = floor(vMade.x + 0.5);
    float seed = vMade.y / 255.0;
    vec3 n = normalize(vWN);
    bool top = abs(n.y) > 0.7;
    vec2 p = top ? vFar.xz : vec2(dot(vFar.xz, vec2(-n.z, n.x)), vFar.y);
    vec2 id; vec2 f; float vis;
    if (k == 1.0) {
      float on = bond(p, vec2(0.5, 0.165), 0.024, id, f, vis);
      float r = h21(id);
      c = mix(c * 0.95, mix(c * 0.58, c * (0.9 + 0.2 * r - 0.16 * step(0.92, r)), on), vis);
    } else if (k == 2.0 || (k == 3.0 && !top)) {
      float on = bond(p, vec2(1.15, 0.46), 0.034, id, f, vis);
      float lip = 1.0 + 0.07 * smoothstep(0.8, 0.95, f.y) - 0.08 * (1.0 - smoothstep(0.05, 0.2, f.y));
      c = mix(c * 0.96, mix(c * 0.6, c * (0.93 + 0.12 * h21(id)) * lip, on), vis);
    } else if (k == 3.0) {
      vec2 s = vec2(0.36, 0.25);
      vec2 q = p / s;
      float row = floor(q.y);
      q.x += 0.5 * mod(row, 2.0) + 0.2 * h21(vec2(row, 3.0));
      id = vec2(floor(q.x), row);
      f = fract(q);
      vec2 w = fwidth(p) / s;
      vec2 a = abs(f - 0.5) * 2.0;
      float on = 1.0 - aa(0.86, pow(pow(a.x, 4.0) + pow(a.y, 4.0), 0.25), 2.0 * max(w.x, w.y));
      vis = 1.0 - smoothstep(0.3, 0.7, max(w.x, w.y));
      c = mix(c * 0.9, mix(c * 0.52, c * (0.86 + 0.28 * h21(id)) * (1.06 - 0.12 * f.y), on), vis);
    } else if (k == 4.0) {
      vec2 s = vec2(2.8, 0.4);
      vec2 q = p / s;
      float row = floor(q.y);
      q.x += h21(vec2(row, 7.0));
      id = vec2(floor(q.x), row);
      f = fract(q);
      vec2 w = fwidth(p) / s;
      vec2 e = min(f, 1.0 - f);
      vec2 j = 0.5 * vec2(0.03, 0.04) / s;
      float on = aa(j.x, e.x, w.x) * aa(j.y, e.y, w.y);
      vis = 1.0 - smoothstep(0.3, 0.7, max(w.x, w.y));
      float grain = 0.97 + 0.06 * h21(vec2(floor(f.y * 7.0), id.y + id.x * 13.0));
      c = mix(c * 0.95, mix(c * 0.5, c * (0.9 + 0.2 * h21(id)) * grain, on), vis);
    } else if (k == 5.0) {
      vec2 q = p / 2.4;
      vec2 g = floor(q);
      vec2 fr = fract(q);
      float d1 = 9.0; float d2 = 9.0; vec2 cell = g;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 pt = o + vec2(h21(g + o), h21(g + o + 17.3)) - fr;
        float d = dot(pt, pt);
        if (d < d1) { d2 = d1; d1 = d; cell = g + o; } else if (d < d2) { d2 = d; }
      }
      float w = length(fwidth(p)) / 2.4;
      float line = (1.0 - aa(0.03, sqrt(d2) - sqrt(d1), w)) * (1.0 - smoothstep(0.03, 0.1, w));
      c *= 0.94 + 0.12 * h21(cell);
      c = mix(c, min(c * 1.3 + 0.04, vec3(1.0)), line * 0.75);
    } else if (k == 6.0) {
      vec2 uv = vFace.xy / max(vFace.zw, vec2(0.001));
      #ifdef LAMP
        /* A lit window: a blind pulled part of the way down, and now and then something standing on the sill. */
        float blind = step(1.0 - (0.1 + 0.5 * fract(seed * 7.13)), uv.y);
        float slat = 0.9 + 0.1 * step(0.5, fract(uv.y * vFace.w / 0.09));
        float thing = step(uv.y, 0.1 + 0.25 * fract(seed * 3.7)) * step(fract(seed * 5.3), 0.6) * step(abs(uv.x - fract(seed * 9.1)), 0.2);
        c *= mix(1.0 - 0.22 * abs(uv.x - 0.5) * 2.0, 0.74 * slat, blind);
        c = mix(c, c * 0.42, thing);
      #else
        /* A dark window: the evening sky in the glass, and one band of glare across it. */
        float g = fract(uv.x * 0.8 + uv.y * 0.5 + seed);
        c = mix(c, uHorizon, 0.1 + 0.2 * uv.y + 0.12 * step(0.5, g) * step(g, 0.62));
      #endif
    }
    if (k < 2.5 || k == 4.0) {
      vec2 e = min(vFace.xy, vFace.zw - vFace.xy);
      vec2 w = fwidth(vFace.xy);
      float t = 0.022;
      float lx = vFace.z > 0.14 ? 1.0 - aa(t, e.x, w.x) : 0.0;
      float ly = vFace.w > 0.14 ? 1.0 - aa(t, e.y, w.y) : 0.0;
      c *= 1.0 - 0.3 * max(lx, ly) * (1.0 - smoothstep(t * 1.2, t * 4.0, max(w.x, w.y)));
    }
    return c;
  }
`;

/** A material for the boxes from the kit: it draws what each box is made of, and fades into the sky like everything else. `lamp` is for the ones that give light, such as lit windows. */
export function surfaced<T extends THREE.Material>(m: T, lamp = false, mirror = false): T {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sky);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 face; attribute vec2 made;\nvarying vec3 vFar; varying vec4 vFace; varying vec2 vMade; varying vec3 vWN;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvFar = (modelMatrix * vec4(transformed, 1.0)).xyz; vFace = face; vMade = made; vWN = mat3(modelMatrix) * normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${lamp ? "#define LAMP\n" : ""}varying vec3 vFar;\n${SKY}\n${FADE}\n${mirror ? SEA : ""}\n${SURFACE}`)
      .replace("#include <clipping_planes_fragment>", dip(mirror))
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = surface(diffuseColor.rgb);")
      .replace("#include <fog_fragment>", finish(mirror));
  };
  m.customProgramCacheKey = () => (lamp ? "surfaced-lamp" : "surfaced") + (mirror ? "-mirror" : "");
  return m;
}
