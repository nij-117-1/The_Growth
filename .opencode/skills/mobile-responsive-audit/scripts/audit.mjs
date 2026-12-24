#!/usr/bin/env node
// Measure pages at phone and tablet sizes. Read-only: it loads pages and takes screenshots.
//
//   node audit.mjs [--out DIR] [--storage-state FILE] [--browser chromium|webkit] URL...
//
// Needs Playwright, resolved from the current directory, then from this script.
// Set PLAYWRIGHT_PATH to a package directory if neither has it.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const SIZES = [
  [320, 640],
  [360, 800],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1280, 800], // desktop baseline, for before/after comparison
];

function loadPlaywright() {
  const candidates = [
    [join(process.cwd(), "noop.js"), "playwright"],
    [join(process.cwd(), "noop.js"), "@playwright/test"],
    [import.meta.url, "playwright"],
  ];
  if (process.env.PLAYWRIGHT_PATH) candidates.unshift([import.meta.url, resolve(process.env.PLAYWRIGHT_PATH)]);
  for (const [from, name] of candidates) {
    try {
      return createRequire(from)(name);
    } catch {}
  }
  console.error("Playwright not found. Run from a project that has it, or set PLAYWRIGHT_PATH.");
  process.exit(2);
}

// Runs in the page.
function measure() {
  const vw = document.documentElement.clientWidth; // not innerWidth: it grows with overflow
  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 4).join(".") : "";
    const label = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim();
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${label ? ` "${label.slice(0, 30)}"` : ""}`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  // Content inside a sideways scroller is reachable; closed drawers are meant to be off screen.
  const excused = (el) => {
    if (el.closest("[inert], [aria-hidden='true']")) return true;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const style = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      if (p !== el && /(auto|scroll)/.test(style.overflowX) && p.scrollWidth > p.clientWidth) return true;
      if (style.position === "fixed" && (r.right <= 0 || r.left >= vw)) return true;
    }
    return false;
  };

  const all = [...document.body.querySelectorAll("*")].filter(visible);
  const outside = all.filter((el) => {
    const r = el.getBoundingClientRect();
    return (r.right > vw + 1 || r.left < -1) && !excused(el);
  });
  // Report the outermost offender and any control cut off inside it.
  const controls = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=menuitem], [role=checkbox], [role=switch]";
  const offscreen = outside.filter((el) => !outside.includes(el.parentElement) || el.matches(controls));

  const targets = all.filter((el) => el.matches(controls) && !excused(el));
  const small = [];
  for (const el of targets) {
    // Links inside a sentence are exempt from the target size rule.
    if (el.tagName === "A" && getComputedStyle(el).display === "inline" && el.parentElement.textContent.trim() !== el.textContent.trim()) continue;
    // A checkbox or radio is also tappable through its label.
    const hit = el.matches("[type=checkbox], [type=radio]") ? (el.closest("label") ?? el) : el;
    const r = hit.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) small.push({ el: describe(el), w: Math.round(r.width), h: Math.round(r.height) });
  }

  return {
    viewportMeta: document.querySelector("meta[name=viewport]")?.content ?? null,
    pageScrollsSideways: document.documentElement.scrollWidth > vw + 1,
    offscreen: offscreen.map(describe),
    targetsUnder24: small.filter((t) => t.w < 24 || t.h < 24),
    targetsUnder44: small.filter((t) => t.w >= 24 && t.h >= 24),
    inputsUnder16px: all
      .filter((el) => el.matches("input:not([type=checkbox], [type=radio], [type=range], [type=submit], [type=button]), select, textarea"))
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map(describe),
    unnamedControls: targets
      .filter((el) => !el.matches("input, select, textarea"))
      .filter((el) => !(el.textContent.trim() || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.title || el.querySelector("img[alt]:not([alt='']), svg title")))
      .map(describe),
  };
}

const { values, positionals: urls } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: "mobile-audit" },
    "storage-state": { type: "string" },
    browser: { type: "string", default: "chromium" },
  },
});
if (!urls.length) {
  console.error("Usage: node audit.mjs [--out DIR] [--storage-state FILE] [--browser chromium|webkit] URL...");
  process.exit(2);
}

const playwright = loadPlaywright();
mkdirSync(values.out, { recursive: true });
const browser = await playwright[values.browser].launch();
const results = [];
let failed = false;

for (const [index, url] of urls.entries()) {
  const slug = `${index + 1}-${new URL(url).pathname.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "root"}`;
  for (const [width, height] of SIZES) {
    const mobile = width < 1280;
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      storageState: values["storage-state"],
    });
    const page = await context.newPage();
    const size = `${width}x${height}`;
    try {
      const response = await page.goto(url, { waitUntil: "load", timeout: 60_000 });
      await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
      const data = await page.evaluate(measure);
      const screenshot = join(values.out, `${slug}-${size}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      const result = { url, finalUrl: page.url(), status: response?.status(), size, screenshot, ...data };
      results.push(result);

      console.log(`\n## ${url} @ ${size}`);
      if (new URL(result.finalUrl).pathname !== new URL(url).pathname) console.log(`WARNING: redirected to ${result.finalUrl}. You may be measuring a login page.`);
      if (result.status >= 400) console.log(`WARNING: HTTP ${result.status}`);
      console.log(`screenshot: ${screenshot}`);
      if (!mobile) continue;
      console.log(`viewport meta: ${data.viewportMeta}`);
      console.log(`page scrolls sideways: ${data.pageScrollsSideways}`);
      for (const key of ["offscreen", "targetsUnder24", "targetsUnder44", "inputsUnder16px", "unnamedControls"]) {
        const list = data[key].map((item) => (typeof item === "string" ? item : `${item.el} ${item.w}x${item.h}`));
        if (list.length) console.log(`${key} (${list.length}): ${list.slice(0, 8).join(" | ")}`);
      }
    } catch (error) {
      failed = true;
      console.log(`\n## ${url} @ ${size}\nFAILED: ${error.message.split("\n")[0]}`);
    } finally {
      await context.close();
    }
  }
}

await browser.close();
writeFileSync(join(values.out, "results.json"), JSON.stringify(results, null, 2));
console.log(`\nFull results: ${join(values.out, "results.json")}`);
process.exit(failed ? 1 : 0);
