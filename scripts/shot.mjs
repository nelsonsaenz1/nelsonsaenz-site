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
 * Other flags: --port 3000, --wait 2500 (ms to let the picture settle once it is drawn), --size 1440x900.
 * A picture is a PNG, or a JPEG if the file name ends in .jpg.
 * It prints any errors the page logged. It exits 1 if the picture was not made.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
if (check !== null) q.set("check", "");
const url = `http://localhost:${port}/?${q}`;
const profile = mkdtempSync(join(tmpdir(), "ride-shot-"));
const file = out ? resolve(out) : null;

const chrome = spawn(
  CHROME,
  ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist", `--window-size=${width},${height}`, "about:blank"],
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
await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
await page("Page.navigate", { url });
const ask = async (expression) => (await page("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
/* Wait until the picture is drawn (and the checker has answered), then let it settle. */
const ready = `(() => { const c = document.querySelector(".ride-canvas"); return !!c && c.dataset.ready === "true" && (${check === null} || !!document.getElementById("ride-check")); })()`;
const began = Date.now();
while (!(await ask(ready))) {
  if (Date.now() - began > 90000) done(1, `The ride did not come up.${logged.length ? `\nThe page logged:\n  ${[...new Set(logged)].slice(0, 12).join("\n  ")}` : ""}`);
  await new Promise((r) => setTimeout(r, 300));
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
