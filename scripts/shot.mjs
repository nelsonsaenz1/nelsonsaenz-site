#!/usr/bin/env node
/**
 * Takes a picture of the ride, or runs the checker, in a headless Chrome.
 * The dev server must be running (npm run dev).
 *
 *   node scripts/shot.mjs out.png --at 3:12            the ride's own camera, 12 units past stop 3
 *   node scripts/shot.mjs out.png --at 3:12 --phone    the same on a phone-sized screen
 *   node scripts/shot.mjs out.png --eye 60,40,-200 --look 0,5,-260 --bare
 *                                                      a camera anywhere (x, y, z), without the page's words
 *   node scripts/shot.mjs --check [name ...]           every piece: boxes, reach, and what is in the camera's tunnel
 *
 *   node scripts/shot.mjs out.jpg --explore 60,40,-200,0.4,-0.2
 *                                                      the home page already flying: x, y, z, then yaw and pitch
 *   node scripts/shot.mjs out.jpg --page /cinch --ready ".dio-canvas[data-ready=true]" --do "document.querySelector('.dio-canvas').scrollIntoView({block:'center'})"
 *                                                      another page: wait for a selector, run some script, then take the picture
 *
 *   add --painted to leave the signs' page elements out and see the faces the world paints
 *   add --dpr 2 for a sharp screen, and --uncapped to let the page draw as fast as it can (to time frames with --do)
 *
 * At most three run at once; a fourth waits its turn.
 * Other flags: --port 3000, --wait 2500 (ms to let the picture settle once it is drawn), --size 1440x900.
 * A picture is a PNG, or a JPEG if the file name ends in .jpg.
 * It prints any errors the page logged. It exits 1 if the picture was not made.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return null;
  const v = args[i + 1] && !args[i + 1].startsWith("--") ? args.splice(i, 2)[1] : (args.splice(i, 1), "");
  return v;
};
const at = flag("at");
const eye = flag("eye");
const look = flag("look");
const phone = flag("phone") !== null;
const bare = flag("bare") !== null;
const explore = flag("explore");
const path = flag("page") || "/";
const until = flag("ready");
const act = flag("do");
const check = flag("check");
const port = flag("port") || "3000";
const settle = Number(flag("wait") || "2500");
const [width, height] = (flag("size") || (phone ? "390x844" : "1440x900")).split("x").map(Number);
const names = check !== null ? [check, ...args].filter(Boolean) : [];
const out = check !== null ? null : args[0];
if (check === null && !out) {
  console.error("Give a file to write the picture to, or --check. See the top of scripts/shot.mjs.");
  process.exit(1);
}

const CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!CHROME) {
  console.error("No Chrome found.");
  process.exit(1);
}

const q = new URLSearchParams();
if (at) q.set("at", at);
if (eye) q.set("eye", eye);
if (look) q.set("look", look);
if (bare) q.set("bare", "");
if (flag("painted") !== null) q.set("painted", "");
if (explore) q.set("explore", explore);
if (check !== null) q.set("check", "");
const url = `http://localhost:${port}${path}?${q}`;
const profile = mkdtempSync(join(tmpdir(), "ride-shot-"));
const file = out ? resolve(out) : null;

/* No more than three of these run at once on one machine. More than that and they starve each other and time out. */
const SLOTS = join(tmpdir(), "ride-shot-slots");
mkdirSync(SLOTS, { recursive: true });
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
let slot = null;
for (let waited = 0; !slot; waited += 400) {
  for (let i = 0; i < 3 && !slot; i++) {
    const p = join(SLOTS, `${i}.pid`);
    try {
      writeFileSync(p, String(process.pid), { flag: "wx" });
      slot = p;
    } catch {
      /* Taken. If the run that took it has died, the slot is free again. */
      try {
        if (!alive(Number(readFileSync(p, "utf8")))) rmSync(p, { force: true });
      } catch {
        /* It was freed between the two looks. */
      }
    }
  }
  if (slot) break;
  if (waited > 900000) {
    console.error("Waited 15 minutes for another picture to finish. Is a run stuck?");
    process.exit(1);
  }
  await new Promise((ok) => setTimeout(ok, 400));
}
process.on("exit", () => rmSync(slot, { force: true }));

const chrome = spawn(
  CHROME,
  ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist", ...(flag("uncapped") !== null ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : []), `--window-size=${width},${height}`, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] },
);
const done = (code, message) => {
  if (message) (code ? console.error : console.log)(message);
  chrome.on("close", () => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      /* A profile folder left in the temp directory is harmless. */
    }
    process.exit(code);
  });
  chrome.kill("SIGKILL");
  /* If Chrome never reports that it closed, leave anyway. */
  setTimeout(() => process.exit(code), 4000);
};
setTimeout(() => done(1, "Timed out. Is the dev server running on this port, and does the page load?"), 120000);

/* Chrome prints the address to steer it by. Everything after that is said over one socket. */
const address = await new Promise((ok) => {
  let err = "";
  chrome.stderr.on("data", (d) => {
    err += d;
    const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) ok(m[1]);
  });
});
const ws = new WebSocket(address);
await new Promise((ok) => ws.addEventListener("open", ok));
let id = 0;
const waiting = new Map();
const logged = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    waiting.get(m.id)(m.result ?? {});
    waiting.delete(m.id);
  } else if (m.method === "Runtime.exceptionThrown") logged.push(m.params.exceptionDetails.exception?.description?.split("\n")[0] ?? m.params.exceptionDetails.text);
  else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logged.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").split("\n")[0]);
});
const send = (method, params = {}, sessionId) => new Promise((ok) => (waiting.set(++id, ok), ws.send(JSON.stringify({ id, method, params, sessionId }))));
const { targetInfos } = await send("Target.getTargets");
const { sessionId } = await send("Target.attachToTarget", { targetId: targetInfos.find((t) => t.type === "page").targetId, flatten: true });
const page = (method, params) => send(method, params, sessionId);
await page("Page.enable");
await page("Runtime.enable");
await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: Number(flag("dpr")) || (phone ? 2 : 1), mobile: phone });
await page("Page.navigate", { url });
const ask = async (expression) => (await page("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
/* Wait until the picture is drawn (and the checker has answered), then let it settle. */
const ready = until
  ? `!!document.querySelector(${JSON.stringify(until)})`
  : `(() => { const c = document.querySelector(".ride-canvas"); return !!c && c.dataset.ready === "true" && (${check === null} || !!document.getElementById("ride-check")); })()`;
const began = Date.now();
while (!(await ask(ready))) {
  if (Date.now() - began > 90000) done(1, `The ride did not come up.${logged.length ? `\nThe page logged:\n  ${[...new Set(logged)].slice(0, 12).join("\n  ")}` : ""}`);
  await new Promise((r) => setTimeout(r, 300));
}
/* Something to do on the page before the picture: a click, a scroll, a key. It may be a promise. */
if (act) {
  const r = await page("Runtime.evaluate", { expression: `(async () => { ${act} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) console.log(`--do failed: ${r.exceptionDetails.exception?.description?.split("\n")[0] ?? r.exceptionDetails.text}`);
  else if (r.result?.value !== undefined) console.log(`--do returned: ${JSON.stringify(r.result.value)}`);
}
await new Promise((r) => setTimeout(r, check === null ? settle : 300));
if (logged.length) console.log(`The page logged:\n  ${[...new Set(logged)].slice(0, 12).join("\n  ")}`);
if (file) {
  const jpeg = /\.jpe?g$/i.test(file);
  const { data } = await page("Page.captureScreenshot", { format: jpeg ? "jpeg" : "png", quality: jpeg ? 88 : undefined });
  writeFileSync(file, Buffer.from(data, "base64"));
  done(0, `Wrote ${file}`);
}
const all = JSON.parse(await ask(`document.getElementById("ride-check").textContent`));
if (all.error) done(1, `The checker failed: ${all.error}`);
console.log(`${all.boxes} boxes in the places, ${all.cityBoxes} in the city, ${all.movers} movers.`);
const spot = (w) => (w ? `stop ${w.stop} ${w.d >= 0 ? "+" : ""}${w.d}` : "?");
for (const p of all.pieces) {
  if (names.length && !names.some((n) => p.name === n || p.name === `city:${n}`)) continue;
  const reach = p.out ? `, from ${spot(p.from)} to ${spot(p.to)}, out ${p.out[0]} to ${p.out[1]}, lift ${p.lift[0]} to ${p.lift[1]}` : "";
  console.log(`\n${p.name}: ${p.boxes} boxes${reach}${p.error ? `\n  COULD NOT BE BUILT: ${p.error}` : ""}`);
  if (p.inTunnel) {
    console.log(`  ${p.inTunnel} boxes stand in the camera's tunnel (first ${p.tunnel.length} shown: where the box's middle is, and its size):`);
    for (const h of p.tunnel) console.log(`    stop ${h.stop} ${h.d >= 0 ? "+" : ""}${h.d}, out ${h.out}, lift ${h.lift}, size ${h.size.join(" x ")}`);
  }
}
done(0);
