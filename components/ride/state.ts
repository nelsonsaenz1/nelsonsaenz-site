import * as THREE from "three";
import { stops } from "@/lib/ride";

/** What every part of the scene shares: the sky's colors, the light's three steps, and where the marble is. */

export const SUN = new THREE.Vector3(-0.22, 0.13, -1).normalize();
export const sky = {
  uTop: { value: new THREE.Color(stops[0]!.top) },
  uHorizon: { value: new THREE.Color(stops[0]!.horizon) },
  uGlow: { value: new THREE.Color(stops[0]!.accent) },
  uDeep: { value: new THREE.Color(stops[0]!.deep) },
  uSun: { value: SUN },
  uTime: { value: 0 },
  /** The angle one drawn pixel covers, so a star can be exactly one pixel. */
  uPx: { value: 0.003 },
};
export const palette = stops.map((s) => ({ top: new THREE.Color(s.top), horizon: new THREE.Color(s.horizon), deep: new THREE.Color(s.deep), accent: new THREE.Color(s.accent) }));

/** The color far things fade to. The scene's fog and the screens' own fade both use it. */
export const mist = new THREE.Color();
/** How quickly things fade with distance. */
export const HAZE = 0.013;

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
  uniform float uTime; uniform float uPx;
  /* Stars: about one pixel each, fixed in the sky, blinking slowly. */
  float stars(vec3 d) {
    vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 70.0;
    vec2 cell = floor(a);
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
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
    float h = fract(sin(n * 91.7) * 43758.5453);
    vec2 a = vec2(atan(d.x, -d.z), d.y);
    vec2 dir = normalize(vec2(h > 0.5 ? 1.0 : -1.0, -0.4));
    vec2 head = vec2(atan(uSun.x, -uSun.z) + (h - 0.5) * 1.1, 0.15 + 0.06 * fract(h * 9.0)) + dir * s * 0.24;
    vec2 rel = a - head;
    float along = dot(rel, -dir);
    float across = abs(rel.x * dir.y - rel.y * dir.x);
    return step(0.0, along) * step(along, 0.08 * (1.0 - s * 0.5)) * step(across, uPx * 0.8);
  }
  /* Flat bands from the horizon up, with a thin dithered seam where two meet, and a low sun cut by gaps. */
  float band(vec3 d, vec2 px) {
    float t = pow(smoothstep(-0.01, 0.23, d.y), 0.85);
    return clamp(floor(t * 6.0 + 0.5 + (bayer4(px) - 0.5) * 0.3) / 6.0, 0.0, 1.0);
  }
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

/** How a far thing fades, as shader code: `pos` is where it is in the world. It ends up the color of the sky behind it. */
export const FADE = /* glsl */ `
  vec3 fade(vec3 c, vec3 pos, vec2 px) {
    vec3 to = pos - cameraPosition;
    float d = length(to);
    vec3 dir = to / d;
    float k = 1.0 - exp(-d * d * ${(HAZE * HAZE).toFixed(8)});
    /* Above the horizon it fades to the band of sky behind it, below to the far water. A far thing takes the horizon as a hard line, as the view behind it does. A near thing is only tinted, so there the line is soft and does not show as a seam. */
    float soft = 0.004 + 0.3 * (1.0 - k) * (1.0 - k);
    vec3 sea = blend(uHorizon, uDeep, 0.6);
    vec3 air = blend(uHorizon, uTop, band(vec3(dir.x, max(dir.y, 0.0), dir.z), px));
    vec3 behind = mix(sea, air, smoothstep(-soft, soft, dir.y));
    return mix(c, linearToOutputTexel(vec4(behind, 1.0)).rgb, k);
  }
`;

/**
 * Makes one of three.js's own materials fade into the sky with distance, in place
 * of its flat fog color. Then a far tower melts into the band of sky behind it and
 * the view ahead stays clean.
 */
export function hazed<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sky);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFar;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvec4 far4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nfar4 = instanceMatrix * far4;\n#endif\nvFar = (modelMatrix * far4).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vFar;\n${SKY}\n${FADE}`)
      .replace("#include <fog_fragment>", "gl_FragColor.rgb = fade(gl_FragColor.rgb, vFar, gl_FragCoord.xy);");
  };
  return m;
}
