"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { city } from "./towers";
import { WATER } from "@/lib/ride";
import { SEA, sky, SKY } from "./state";

/**
 * Draws the city. Every tower is plain boxes, and this shader puts the floors and
 * windows on them: a grid, ribbons or tall strips, some with a light on. Too far
 * away to count, the windows run together into the wall's average, so nothing
 * shimmers. The walls are the level's own colors, lit from where the sun sets.
 */
export function City() {
  const [material, mirror] = useMemo(() => [false, true].map(paint), []);
  const geometry = city().geometry;
  return (
    <>
      {/* The city is the furthest thing, so it is drawn after the places and only where they leave a gap. */}
      <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={0.5} />
      {/* The same city upside down under the water: its reflection. It is drawn after the real world. */}
      <mesh geometry={geometry} material={mirror} position-y={2 * WATER} scale-y={-1} renderOrder={1} frustumCulled={false} />
    </>
  );
}

/** The city's material. `mirror` is the one for its reflection. */
function paint(mirror: boolean) {
  return new THREE.ShaderMaterial({
        uniforms: { ...sky },
        defines: mirror ? { MIRROR: "" } : {},
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          attribute vec4 info;
          varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec4 vInfo;
          void main() {
            vUv = uv; vInfo = info; vN = normal;
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec4 vInfo;
          ${SKY}
          ${SEA}
          float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          /* The city is far bigger than a place on the rail, so it has thinner air of its own: a tower a long way off is a clean shape against the sky, not a ghost. The mist still lies on the water and takes the foot of every far tower. */
          vec3 air(vec3 c, vec3 pos, vec2 px, float lit) {
            vec3 to = pos - cameraPosition;
            float d = length(to);
            vec3 dir = to / d;
            float k = 1.0 - exp(-d * d * ${(0.00125 * 0.00125).toFixed(10)});
            float low = 1.0 - smoothstep(0.0, 52.0, pos.y - ${WATER.toFixed(1)});
            k = max(k, (1.0 - exp(-d * d * ${(0.0042 * 0.0042).toFixed(10)})) * low);
            k *= 1.0 - 0.35 * lit;
            float soft = 0.004 + 0.3 * (1.0 - k) * (1.0 - k);
            vec3 sea = offing(-dir.y);
            vec3 up = blend(uHorizon, uTop, band(vec3(dir.x, max(dir.y, 0.0), dir.z), px));
            vec3 behind = mix(sea, up, smoothstep(-soft, soft, dir.y));
            return mix(c, linearToOutputTexel(vec4(behind, 1.0)).rgb, k);
          }
          void main() {
            /* In the reflection, what stood below the water would stand above it: leave that out. The real point is the same distance above the water as this one is below. */
            vec3 at = vW;
            #ifdef MIRROR
              if (vW.y > ${WATER.toFixed(1)}) discard;
              at.y = ${(2 * WATER).toFixed(1)} - vW.y;
            #else
              /* Nothing real is drawn under the water. */
              if (vW.y < ${WATER.toFixed(1)}) discard;
            #endif
            vec3 n = normalize(vN);
            float up = step(0.6, n.y);
            /* Three steps of light, from the side the sun is on. */
            float l = dot(n, normalize(vec3(uSun.x * 3.0, 0.5, uSun.z)));
            float tone = mix(l > 0.4 ? 1.0 : (l > -0.25 ? 0.66 : 0.42), 0.9, up);
            vec3 wall = blend(uDeep, uHorizon, clamp((0.14 + 0.24 * vInfo.x) * tone + 0.04, 0.0, 1.0));
            vec3 col = wall;
            float glow = 0.0;
            if (up < 0.5 && vInfo.z > 0.5) {
              vec2 q = vUv / vec2(2.4, 3.2);
              vec2 id = floor(q);
              vec2 f = fract(q);
              vec2 w = fwidth(q);
              float inx = smoothstep(0.2 - w.x, 0.2 + w.x, f.x) * (1.0 - smoothstep(0.8 - w.x, 0.8 + w.x, f.x));
              float iny = smoothstep(0.24 - w.y, 0.24 + w.y, f.y) * (1.0 - smoothstep(0.78 - w.y, 0.78 + w.y, f.y));
              /* 1 is a window to each bay and floor, 2 is glass in tall strips, 3 is glass in ribbons round the floor. */
              if (vInfo.z > 2.5) { inx = 1.0; id.x = floor(q.x / 3.0); }
              else if (vInfo.z > 1.5) { iny = mix(iny, 1.0, 0.85); }
              float win = inx * iny;
              float area = vInfo.z > 2.5 ? 0.54 : (vInfo.z > 1.5 ? 0.56 : 0.32);
              float h = hash2(id + vInfo.w * 91.0 + n.xz * 7.0);
              float on = step(h, vInfo.y);
              /* One window in fourteen is somebody coming home or going to bed: it changes, on a slow clock of its own. A wall with no lit windows at all stays dark. */
              float who = hash2(id.yx + vInfo.w * 17.0 + 3.7);
              float turn = step(0.93, who) * step(0.001, vInfo.y) * step(0.5, fract(uTime / (26.0 + 44.0 * fract(who * 57.0)) + h));
              on = abs(on - turn);
              vec3 dark = wall * 0.5;
              vec3 warm = blend(vec3(1.0, 0.91, 0.68), uGlow, 0.3);
              float far = smoothstep(0.3, 1.0, max(w.x, w.y));
              float cover = mix(win, area, far);
              float lit = mix(on, vInfo.y, far);
              col = mix(wall, mix(dark, warm, lit), cover);
              glow = cover * lit;
            }
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
            /* A lit window carries a little further through the air than the wall round it. */
            gl_FragColor.rgb = air(gl_FragColor.rgb, at, gl_FragCoord.xy, glow);
            #ifdef MIRROR
              /* Where the line of sight meets the water, the water shows through the reflection. */
              vec3 ray = vW - cameraPosition;
              vec3 P = cameraPosition + ray * ((cameraPosition.y - ${WATER.toFixed(1)}) / max(cameraPosition.y - vW.y, 0.001));
              vec3 water = linearToOutputTexel(vec4(sea(P, gl_FragCoord.xy), 1.0)).rgb;
              gl_FragColor.rgb = mix(water, gl_FragColor.rgb, mirrored(P, at.y - ${WATER.toFixed(1)}));
            #endif
          }`,
  });
}
