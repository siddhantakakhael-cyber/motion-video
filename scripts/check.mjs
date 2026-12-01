import { mkdirSync } from "node:fs";
import path from "node:path";
import { launch } from "./lib/browser.mjs";
import { serve } from "./lib/server.mjs";

/**
 * Contact sheet: grab N stills from a video folder in one page load, so a new
 * scene can be checked against its script before an 18-minute render.
 *
 *   node scripts/check.mjs videos/<slug> out/preview 1.2 5.5 9.4 ...
 */
const [dir, outDir, ...times] = process.argv.slice(2);
if (!dir || !outDir || !times.length) {
  console.error("usage: node scripts/check.mjs videos/<slug> <out-dir> <t...>");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const server = await serve(process.cwd());
const browser = await launch({ width: 1080, height: 1920 });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message.slice(0, 300)));
  page.on("console", (m) => {
    if (m.type() === "error") console.error("console:", m.text().slice(0, 300));
  });
  await page.goto(`http://127.0.0.1:${server.port}/${dir}/index.html`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.TIMING && typeof window.seek === "function");
  await page.evaluate(async () => {
    if (window.READY) await window.READY;
  });
  for (const t of times) {
    await page.evaluate((s) => window.seek(s), Number(t));
    const file = path.join(outDir, `t${Number(t).toFixed(2)}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
    console.log(file);
  }
} finally {
  await browser.close();
  await server.close();
}
