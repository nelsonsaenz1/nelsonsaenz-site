/**
 * Films the ride as one continuous shot, from the real scene, a frame at a time.
 *
 * Needs: a production build running (`npx next build && npx next start -p 4314`),
 * Playwright with Chromium, and ffmpeg on the path.
 *
 *   node scripts/trailer.mjs --crf 12 --out master.mp4   whole film, as a large master
 *   node scripts/trailer.mjs --range 0:280 --out a.mp4   part of it (frames, end not included)
 *   node scripts/trailer.mjs --stills dir --every 20     png stills only, to judge the pacing
 *   node scripts/trailer.mjs --poster public/trailer-poster.jpg   one still of the Dumbo street
 *   node scripts/trailer.mjs --og public/og.png          the 1200x630 share card, words on
 *
 * Other flags: --url http://localhost:4314  --size 1280x720  --gpu (use the real GPU, not software).
 * If Playwright is installed outside the repo, set NODE_PATH to its node_modules.
 * Parts made with --range join with: ffmpeg -f concat -safe 0 -i list.txt -c copy master.mp4
 * The two files on the site are encoded from the master (under 5 MB and under 1.2 MB):
 *   ffmpeg -i master.mp4 -c:v libx264 -pix_fmt yuv420p -crf 23 -preset veryslow -movflags +faststart public/trailer.mp4
 *   ffmpeg -ss 11.4 -t 7.6 -i master.mp4 -an -c:v libx264 -pix_fmt yuv420p -crf 24 -preset veryslow -movflags +faststart public/trailer-loop.mp4
 * The loop runs from the rest at MetaOrtho, down the Dumbo street, to the rest at Glacwell.
 *
 * The beat sheet is `beats` below. A rest holds the marble on a stop while the clock
 * keeps running, so the water, the lamps and the train stay alive. A leg carries it
 * to the next stop and eases in and out, so nothing snaps. Lengths are uneven on purpose.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

export const FPS = 30;
const STOPS = 8;
/** Seconds at each stop, then seconds to reach the next one. */
export const beats = [
  { stop: "Start pier", rest: 2.0, leg: 2.6 },
  { stop: "Cinch billboard", rest: 2.0, leg: 4.0 },
  { stop: "MetaOrtho pier", rest: 1.0, leg: 2.0 },
  { stop: "Dumbo street", rest: 3.4, leg: 1.8 },
  { stop: "Glacwell shop", rest: 1.2, leg: 1.2 },
  { stop: "Patch bay", rest: 0.8, leg: 1.0 },
  { stop: "Gold gate", rest: 1.2, leg: 1.8 },
  { stop: "End pier", rest: 2.0, leg: 0 },
];
export const SECONDS = beats.reduce((s, b) => s + b.rest + b.leg, 0);
export const FRAMES = Math.round(SECONDS * FPS);

const smoother = (k) => k * k * k * (k * (k * 6 - 15) + 10);
/** Where the marble is on the rail (0 to 1) at a time in seconds. */
export const progress = (time) => {
  let t = time;
  for (let i = 0; i < beats.length; i++) {
    const { rest, leg } = beats[i];
    if (t < rest || !leg) return i / (STOPS - 1);
    t -= rest;
    if (t < leg) return (i + smoother(t / leg)) / (STOPS - 1);
    t -= leg;
  }
  return 1;
};

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : (args[i + 1] ?? "");
};
const has = (name) => args.includes(`--${name}`);

const url = flag("url", "http://localhost:4314");
const [width, height] = flag("size", "1280x720").split("x").map(Number);
const [from, to] = flag("range", `0:${FRAMES}`).split(":").map(Number);
const every = Number(flag("every", "1"));
const stills = flag("stills", "");
const out = flag("out", "master.mp4");
const launch = { args: has("gpu") ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };

const open = async (browser, viewport, query) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.goto(`${url}/?${query}`, { waitUntil: "networkidle" });
  await page.waitForFunction("window.__ready === true", null, { timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
};

const browser = await chromium.launch(launch);
try {
  if (has("og")) {
    /* The share card is the page itself on the Dumbo street, words and all. */
    const page = await open(browser, { width: 1200, height: 630 }, "cam=hero&capture=1");
    await page.evaluate((p) => window.__seek(p, 3), 3 / (STOPS - 1));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: flag("og", "public/og.png") });
  } else if (has("poster")) {
    const page = await open(browser, { width, height }, "capture=1&hud=0");
    await page.evaluate((p) => window.__seek(p, 15), 3 / (STOPS - 1));
    await page.screenshot({ path: flag("poster", "public/trailer-poster.jpg"), type: "jpeg", quality: 88 });
  } else {
    const page = await open(browser, { width, height }, "capture=1&hud=0");
    if (stills) mkdirSync(stills, { recursive: true });
    const ff = stills
      ? null
      : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", flag("crf", "20"), "-preset", "slow", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
    const began = Date.now();
    for (let f = from; f < to; f += every) {
      const time = f / FPS;
      await page.evaluate(([p, t]) => window.__seek(p, t), [progress(time), time]);
      const png = await page.screenshot(stills ? { path: join(stills, `f${String(f).padStart(4, "0")}.png`) } : {});
      if (ff && !ff.stdin.write(png)) await new Promise((go) => ff.stdin.once("drain", go));
      if ((f - from) % (30 * every) === 0) console.log(`frame ${f} of ${to}, ${((Date.now() - began) / 1000).toFixed(0)} s`);
    }
    if (ff) {
      ff.stdin.end();
      await new Promise((done) => ff.on("close", done));
    }
  }
} finally {
  await browser.close();
}
