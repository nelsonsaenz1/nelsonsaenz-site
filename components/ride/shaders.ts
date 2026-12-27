import { Color, Vector3 } from "three";
import { POP, stops, SUN_TURN } from "@/lib/ride";

/**
 * Every shader on the ride. They share one set of numbers, so the sky, the water,
 * the marble and the places always agree on the colors, the sun and where the marble is.
 *
 * WORLD: still water at dusk with a rail across it. TIME: the minute after sunset.
 * HERO SHOT: the Dumbo street, with the bridge tower and the skyline against the sun.
 */

/** One sun. It is the disc in the sky, the direction things are lit from, and the tint of the fog. */
const turn = (SUN_TURN * Math.PI) / 180;
export const SUN = new Vector3(Math.sin(turn), 0.13, -Math.cos(turn)).normalize();

export const U = {
  uTop: { value: new Color(stops[0]!.top) },
  uHorizon: { value: new Color(stops[0]!.horizon) },
  uGlow: { value: new Color(stops[0]!.accent) },
  uDeep: { value: new Color(stops[0]!.deep) },
  uFog: { value: new Color(stops[0]!.horizon) },
  uSun: { value: SUN },
  /** Seconds. Everything that idles reads this one clock. */
  uTime: { value: 0 },
  /** The angle one drawn pixel covers, so a star can be exactly one pixel. */
  uPx: { value: 0.003 },
  /** How far along the rail the marble is, 0 to 1. Pop-ups, lamps, cables and screens all read it. */
  uP: { value: 0 },
  /** The 28 lamps: where the first one lights, and the gap to the next. */
  uLamp: { value: new Vector3(2, 1, 0) },
  /** The ice floe: x, z and radius, for the shallow water around it. */
  uFloe: { value: new Vector3(0, 0, 1) },
};
export const FOG = 0.0046;

const COMMON = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uDeep; uniform vec3 uFog; uniform vec3 uSun;
  uniform float uTime; uniform float uPx; uniform float uP; uniform vec3 uLamp; uniform vec3 uFloe;
  /* Whole-number hashes. A sine hash bands and repeats on some phones, this does not. */
  uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
  float hash2(vec2 p) { ivec2 i = ivec2(floor(p)); return float(pcg(uint(i.x) + pcg(uint(i.y)))) * (1.0 / 4294967296.0); }
  float hash1(float p) { return float(pcg(uint(int(floor(p))))) * (1.0 / 4294967296.0); }
  /* An ordered dither from the drawn pixel's own position, with no texture. Used only on the seam between two flat colors. */
  float dither(vec2 px) { return fract(52.9829189 * fract(dot(floor(px), vec2(0.06711056, 0.00583715)))); }
  /* Blend two colors the way the eye reads them, so a light color does not swamp a dark one. */
  vec3 blend(vec3 a, vec3 b, float k) { return pow(mix(pow(a, vec3(0.4545)), pow(b, vec3(0.4545)), k), vec3(2.2)); }
`;

const SKY = /* glsl */ `
  /* Stars: about one pixel each, fixed in the sky, blinking slowly. */
  float stars(vec3 d) {
    vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 70.0;
    vec2 cell = floor(a);
    float h = hash2(cell);
    vec2 o = vec2(fract(h * 13.7), fract(h * 91.3)) * 0.6 + 0.2;
    vec2 off = abs(a - cell - o);
    float on = step(0.962, h) * step(max(off.x, off.y), uPx * 70.0 * 0.52);
    return on * step(0.22, fract(h * 57.0 + uTime * (0.12 + 0.3 * fract(h * 7.0))));
  }
  /* Every few seconds one star falls: a short streak that crosses the sky and is gone. */
  float shoot(vec3 d) {
    float n = floor(uTime / 9.0);
    float s = fract(uTime / 9.0) / 0.07;
    if (s > 1.0) return 0.0;
    float h = hash1(n + 40.0);
    vec2 a = vec2(atan(d.x, -d.z), d.y);
    vec2 dir = normalize(vec2(h > 0.5 ? 1.0 : -1.0, -0.4));
    vec2 head = vec2(atan(uSun.x, -uSun.z) + (h - 0.5) * 1.1, 0.15 + 0.06 * fract(h * 9.0)) + dir * s * 0.24;
    vec2 rel = a - head;
    float along = dot(rel, -dir);
    float across = abs(rel.x * dir.y - rel.y * dir.x);
    return step(0.0, along) * step(along, 0.08 * (1.0 - s * 0.5)) * step(across, uPx * 0.8);
  }
  /* Flat bands from the horizon up, with a thin dithered seam where two meet, and a low sun cut by gaps. */
  vec3 sky(vec3 d, vec2 px, float sharp) {
    float t = pow(smoothstep(-0.01, 0.23, d.y), 0.85);
    float q = floor(t * 6.0 + 0.5 + (dither(px) - 0.5) * 0.3) / 6.0;
    vec3 c = blend(uHorizon, uTop, clamp(q, 0.0, 1.0));
    float r = 0.1;
    float y = (d.y - uSun.y) / r;
    float gap = step(y, 0.1) * step(fract(y * 3.5), 0.16 + 0.34 * clamp(-y, 0.0, 1.0));
    float disc = step(length(d - uSun), r) * step(0.0, dot(d, uSun)) * (1.0 - gap);
    c = mix(c, uGlow, sharp * stars(d) * step(0.45, q) * (1.0 - disc) * 0.85);
    c = mix(c, vec3(1.0), sharp * shoot(d) * step(0.0, d.y));
    return mix(c, uGlow, disc);
  }
`;

export const WORLD_VERT = /* glsl */ `
  varying vec3 vW; varying vec3 vN; varying vec3 vO;
  void main() {
    vO = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const SKY_FRAG = /* glsl */ `${COMMON}${SKY}
  varying vec3 vO;
  void main() {
    gl_FragColor = vec4(sky(normalize(vO), gl_FragCoord.xy, 1.0), 1.0);
    #include <colorspace_fragment>
  }
`;

export const WATER_FRAG = /* glsl */ `${COMMON}${SKY}
  varying vec3 vW;
  void main() {
    vec3 toEye = cameraPosition - vW;
    float d = length(toEye);
    vec3 V = toEye / d;
    vec2 p = vW.xz;
    /* Four trains of waves, each a sine running its own way. Their slopes add up to the surface's tilt, with no texture. */
    vec2 g = vec2(0.0);
    float h = 0.0;
    #define WAVE(dir, k, w, a) { float ph = dot(dir, p) * k + uTime * w; h += a * sin(ph); g += dir * (a * k * cos(ph)); }
    WAVE(vec2(0.96, 0.28), 0.23, 0.42, 0.34)
    WAVE(vec2(-0.6, 0.8), 0.55, 0.8, 0.12)
    WAVE(vec2(0.8, -0.6), 0.95, 1.2, 0.055)
    WAVE(vec2(0.2, -0.98), 1.7, 1.7, 0.024)
    /* Far water is calm, or the small picture would crawl. */
    float calm = 1.0 / (1.0 + d * d * 0.0007);
    vec3 N = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));
    vec3 Rf = reflect(-V, N);
    Rf.y = abs(Rf.y) + 0.002;
    vec3 c = blend(uDeep, sky(normalize(Rf), gl_FragCoord.xy, 0.0), 0.42);
    /* The top of each swell is one flat step lighter. */
    float crest = step(0.74, h / 0.54 * calm + (dither(gl_FragCoord.xy) - 0.5) * 0.08);
    c = blend(c, uHorizon, crest * 0.16);
    /* Glints: short dashes on the surface that blink on and off. They are cut on a grid fixed to the water, so they do not swim when the camera moves. */
    vec2 cell = floor(vec2(p.x * 0.3, p.y * 1.2));
    float hh = hash2(cell);
    float on = step(0.972, hh) * step(0.5, fract(hh * 37.0 + uTime * 0.3)) * smoothstep(110.0, 24.0, d);
    c = mix(c, uGlow, on * 0.7);
    /* Shallow water around the ice: paler, with a lace of light on the bottom. */
    float fd = length(p - uFloe.xy);
    if (fd < uFloe.z * 2.1) {
      float shallow = smoothstep(uFloe.z * 2.1, uFloe.z * 1.05, fd);
      vec2 q = floor(p / 0.3) * 0.3;
      float a = sin(q.x * 1.7 + sin(q.y * 1.3 + uTime * 0.6) * 1.5 + uTime * 0.4);
      float b = sin(q.y * 1.9 + sin(q.x * 1.1 - uTime * 0.5) * 1.5);
      float lace = step(abs(a + b), 0.2);
      c = blend(c, uHorizon, shallow * 0.3);
      c = blend(c, uGlow, lace * shallow * 0.5);
    }
    /* Far water steps toward the horizon's color. */
    float f = 1.0 - exp(-d * 0.0034);
    f = floor(f * 5.0 + 0.5 + (dither(gl_FragCoord.xy) - 0.5) * 0.22) / 5.0;
    gl_FragColor = vec4(blend(c, blend(uHorizon, uDeep, 0.6), clamp(f, 0.0, 1.0)), 1.0);
    #include <colorspace_fragment>
  }
`;

export const MARBLE_FRAG = /* glsl */ `${COMMON}
  varying vec3 vN; varying vec3 vO;
  void main() {
    /* Lit from the camera's upper left in three flat tones, with one square of shine. */
    vec3 N = normalize(mat3(viewMatrix) * normalize(vN));
    float l = dot(N, normalize(vec3(-0.45, 0.7, 0.55))) + (dither(gl_FragCoord.xy) - 0.5) * 0.1;
    float tone = l > 0.55 ? 1.0 : (l > 0.05 ? 0.8 : 0.58);
    vec3 body = mix(vec3(0.97, 0.94, 0.88), uTop, step(abs(vO.y), 0.19));
    vec3 c = body * tone;
    if (dot(N, normalize(vec3(-0.5, 0.62, 0.6))) > 0.97) c = vec3(1.0);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Places, rail and everything else built from boxes. */
export const PLACE_VERT = /* glsl */ `${COMMON}
  attribute vec3 aColor; attribute vec3 aPivot; attribute vec4 aAxis; attribute vec2 aTime; attribute vec4 aFx;
  varying vec3 vC; varying vec3 vN; varying vec3 vN0; varying vec3 vW; varying vec3 vO; varying vec4 vFx;
  float spring(float x) { return x <= 0.0 ? 0.0 : 1.0 - exp(-6.5 * x) * cos(9.5 * x); }
  vec3 swing(vec3 v, vec3 k, float a) { float c = cos(a); float s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
  void main() {
    vec3 pos = position;
    vec3 nrm = normal;
    #ifdef USE_INSTANCING
      pos = (instanceMatrix * vec4(pos, 1.0)).xyz;
      nrm = normalize(mat3(instanceMatrix) * nrm);
    #endif
    vO = pos;
    vN0 = nrm;
    float kind = aFx.x;
    /* Secondary things move twelve times a second, like a sprite. */
    float t12 = floor(uTime * 12.0) / 12.0;
    if (kind == 5.0) {
      pos += aPivot * fract(t12 * aAxis.w + aFx.y);
    } else {
      if (kind == 7.0) pos.y += 0.16 * step(0.5, fract(t12 * 1.3 + aFx.y));
      if (kind == 6.0) pos.y += 0.09 * sin(uTime * 0.9 + aFx.y * 6.283);
      if (kind == 8.0) pos += aAxis.xyz * (sin(t12 * 5.0 - aFx.z * 5.0 + aFx.y) * 0.24 * aFx.z);
      if (aAxis.w != 0.0) {
        /* A pop-up turns on its hinge and does nothing else: no growing, no fading. */
        float up = spring((uP - aTime.x) / ${POP.toFixed(4)}) * spring((aTime.y + ${POP.toFixed(4)} - uP) / ${POP.toFixed(4)});
        float a = aAxis.w * (1.0 - up);
        pos = aPivot + swing(pos - aPivot, aAxis.xyz, a);
        nrm = swing(nrm, aAxis.xyz, a);
      }
    }
    vC = aColor;
    vFx = aFx;
    vec4 w = modelMatrix * vec4(pos, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * nrm);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const PLACE_FRAG = /* glsl */ `${COMMON}
  varying vec3 vC; varying vec3 vN; varying vec3 vN0; varying vec3 vW; varying vec3 vO; varying vec4 vFx;
  /* Key artwork arrives as a few flat blocks and resolves to full detail as the marble pulls in. Scroll back and it goes back to blocks. */
  vec2 reveal(vec2 uv, float at, out float k) {
    k = clamp((uP - at) / 0.014, 0.0, 1.0);
    if (k >= 1.0) return uv;
    float res = k < 0.25 ? 2.0 : (k < 0.5 ? 4.0 : (k < 0.75 ? 8.0 : 16.0));
    return (floor(uv * res) + 0.5) / res;
  }
  /* Lines of code, scrolling up a line at a time. */
  float code(vec2 uv) {
    float rows = 16.0;
    float row = floor((1.0 - uv.y) * rows) + floor(uTime * 5.0);
    float fy = fract((1.0 - uv.y) * rows);
    float h = hash1(row + 100.0);
    float indent = 0.06 + floor(h * 4.0) * 0.07;
    float len = 0.18 + 0.62 * hash1(row * 3.0 + 7.0);
    float on = step(indent, uv.x) * step(uv.x, indent + len) * step(0.22, fy) * step(fy, 0.72);
    on *= step(0.16, fract(uv.x * 7.0 + h * 5.0));
    return on * step(0.14, hash1(row * 5.0 + 1.0));
  }
  void main() {
    float kind = floor(vFx.x + 0.5);
    float param = vFx.y;
    vec2 uv = vFx.zw;
    vec3 N = normalize(vN);
    vec3 base = vC;
    float glow = 0.0;
    float d = length(cameraPosition - vW);
    float t12 = floor(uTime * 12.0);
    float k = 1.0;
    if (kind == 4.0) {
      /* Foam: hard squares that come and go around anything standing in the water. */
      vec2 cell = floor(vO.xz / 0.42);
      float h = hash2(cell);
      if (fract(h * 7.0 + floor(uTime * 1.4 + h * 5.0) * 0.37) < 0.5) discard;
      base = blend(uHorizon, vec3(1.0), 0.72);
      glow = 1.0;
    } else if (kind == 1.0) {
      /* A lamp. Dark until the marble reaches it, then lit, with a small flicker. */
      if (uP >= param) glow = 0.9 + 0.1 * step(0.3, hash2(vec2(t12, param * 4099.0 + vO.x * 3.0 + vO.z)));
      else base *= 0.3;
    } else if (kind == 2.0) {
      vec2 q = reveal(uv, param, k);
      float on = code(q);
      float bright = step(0.8, hash1(floor((1.0 - q.y) * 16.0) + floor(uTime * 5.0) + 9.0));
      base = mix(uDeep * 0.6 + vC * 0.05, mix(vC, uGlow, bright), on);
      glow = 1.0;
    } else if (kind == 13.0) {
      /* The phone: rows of app tiles, and exactly one of them lit. */
      vec2 q = reveal(uv, param, k);
      vec2 grid = vec2(4.0, 3.0);
      vec2 cell = floor(q * grid);
      vec2 f = fract(q * grid);
      float tile = step(0.2, f.x) * step(f.x, 0.8) * step(0.17, f.y) * step(f.y, 0.83);
      float mine = step(abs(cell.x - 2.0), 0.1) * step(abs(cell.y - 1.0), 0.1);
      vec3 dim = mix(vC * 0.34, uTop * 0.9, hash2(cell + 3.0));
      base = mix(uDeep * 0.6, mix(dim, uGlow, mine), tile);
      glow = 1.0;
    } else if (kind == 3.0) {
      /* The dial: 28 squares around the edge, one for each lamp that is lit, and one block in the middle when all of them are. */
      vec2 q = reveal(uv, param, k);
      vec2 cell = floor(q * 8.0);
      vec2 f = fract(q * 8.0);
      float inside = step(0.14, f.x) * step(f.x, 0.86) * step(0.14, f.y) * step(f.y, 0.86);
      float lit = clamp(floor((uP - uLamp.x) / uLamp.y) + 1.0, 0.0, 28.0);
      float idx = -1.0;
      if (cell.y > 6.5) idx = cell.x;
      else if (cell.x > 6.5) idx = 7.0 + (7.0 - cell.y);
      else if (cell.y < 0.5) idx = 14.0 + (7.0 - cell.x);
      else if (cell.x < 0.5) idx = 21.0 + cell.y;
      vec3 c = uDeep * 0.7;
      if (idx > -0.5) c = mix(c, idx < lit ? uGlow : vC * 0.3, inside);
      vec2 mid = abs(q - 0.5);
      if (max(mid.x, mid.y) < 0.2) c = lit > 27.5 ? uGlow : vC * 0.3;
      base = c;
      glow = 1.0;
    } else if (kind == 9.0) {
      /* A sign's face, behind its logo. */
      vec2 q = reveal(uv, param, k);
      if (k < 1.0) { float h = hash2(floor(q * 16.0) + 11.0); base = h < 0.34 ? uHorizon : (h < 0.6 ? uTop : vC); }
      vec2 e = abs(uv - 0.5);
      if (max(e.x, e.y) > 0.47) base = uDeep * 0.5;
      glow = 0.8;
    } else if (kind == 10.0) {
      /* Rows of windows, some lit. */
      if (abs(vN0.y) < 0.5) {
        float size = max(1.0, floor(param));
        vec3 tg = normalize(cross(vec3(0.0, 1.0, 0.0), vN0));
        vec2 g = vec2(dot(vO, tg) / (1.5 * size), vO.y / (1.9 * size));
        vec2 f = fract(g);
        if (f.x > 0.26 && f.x < 0.74 && f.y > 0.24 && f.y < 0.74) {
          if (hash2(floor(g) + floor(dot(vO, vN0) * 0.3)) < fract(param)) { base = uGlow; glow = 0.85; }
          else base *= 0.6;
        }
      }
    } else if (kind == 11.0) {
      /* Planks. */
      if (N.y > 0.5 && d < 60.0 && fract(uv.y * param) < 0.1) base *= 0.72;
    } else if (kind == 12.0) {
      /* Cobbles: a grid fixed to the ground, each stone its own shade. */
      if (N.y > 0.5 && d < 46.0) base *= 0.82 + 0.3 * hash2(floor(vO.xz / (param > 0.0 ? param : 0.7)));
    }
    /* Three flat tones from one sun. The side away from it is lit by the sky, so a shadow takes the sky's color and never goes gray or black. */
    float l = dot(N, uSun) + (dither(gl_FragCoord.xy) - 0.5) * 0.05;
    float tone = l > 0.1 ? 1.0 : (l > -0.5 ? 0.4 : 0.0);
    vec3 sun = mix(vec3(1.0), uGlow, 0.4) * 0.75;
    vec3 fill = mix(uDeep, mix(uTop, uHorizon, 0.45), N.y * 0.5 + 0.5) * 0.72 + 0.15;
    vec3 c = mix(base * (tone * sun + fill), base, glow);
    /* Distance takes things toward the horizon in steps. */
    float f = 1.0 - exp(-pow(d * ${FOG.toFixed(4)}, 2.0));
    f = floor(f * 7.0 + 0.5 + (dither(gl_FragCoord.xy) - 0.5) * 0.3) / 7.0;
    c = mix(c, uFog, clamp(f, 0.0, 1.0) * (1.0 - 0.45 * glow));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;
