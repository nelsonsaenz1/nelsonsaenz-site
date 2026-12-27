import * as THREE from "three";
import { along } from "@/lib/ride";
import { ledger } from "./kit";

/**
 * Ways to look at the world while building it, set in the page's address.
 * `?at=3:12` holds the marble 12 units past stop 3.
 * `?eye=40,30,-200&look=0,5,-260` puts the camera anywhere, looking anywhere.
 * `?bare` hides the page's own words, leaving the picture.
 * `?check` lists every piece, its size, and what stands in the camera's way.
 * `?painted` leaves the signs' page elements out, so every sign shows as the world paints it.
 * None of them is linked from the site. `scripts/shot.mjs` uses them.
 */
export const dev = {
  /** Where the marble is held, 0 to 1, or -1. */
  pin: -1,
  eye: null as THREE.Vector3 | null,
  look: new THREE.Vector3(),
  bare: false,
  check: false,
  painted: false,
  /** True when any of these is set, so the picture is not made lighter for a slow machine. */
  on: false,
};

if (typeof location !== "undefined") {
  const q = new URLSearchParams(location.search);
  const three = (s: string | null) => {
    const n = (s ?? "").split(",").map(Number);
    return n.length === 3 && n.every(Number.isFinite) ? new THREE.Vector3(n[0], n[1], n[2]) : null;
  };
  const at = (q.get("at") ?? "").split(":").map(Number);
  if (q.has("at") && at.every(Number.isFinite)) dev.pin = Math.min(1, Math.max(0, along(at[0] ?? 0, at[1] ?? 0)));
  dev.eye = three(q.get("eye"));
  dev.look = three(q.get("look")) ?? dev.look;
  dev.bare = q.has("bare");
  dev.check = q.has("check");
  dev.painted = q.has("painted");
  dev.on = dev.pin >= 0 || !!dev.eye || dev.bare || dev.check;
  if (dev.check) ledger.all = [];
}
