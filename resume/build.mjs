// Prints resume.html to public/Nelson_Saenz_Resume.pdf. Needs Playwright with Chromium: npm i -g playwright
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const at = (path) => new URL(path, import.meta.url);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(at("resume.html").href);
await page.evaluate(() => document.fonts.ready);
const spare = await page.evaluate(() => document.body.getBoundingClientRect().bottom - document.body.lastElementChild.getBoundingClientRect().bottom);
console.log(`Space left at the bottom: ${Math.round(spare)}px`);
if (spare < 20) throw new Error("The resume no longer fits on one page.");
await page.pdf({ path: fileURLToPath(at("../public/Nelson_Saenz_Resume.pdf")), format: "letter", printBackground: true, tagged: true });
await browser.close();
