// Gera os ícones do app (PNG) a partir do desenho da canetinha. Rode: node scripts/gerar-icones.mjs
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const req = createRequire(execSync("npm root -g").toString().trim() + "/");
const { chromium } = req("playwright");
import { writeFileSync } from "node:fs";

const pen = (bg, pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${bg === "none" ? 0 : pad ? 0 : 14}" fill="${bg}"/>
  <g transform="translate(32 32) scale(${pad ? 0.62 : 0.8}) translate(-32 -32)">
    <g transform="rotate(-35 32 32)">
      <rect x="22" y="8" width="20" height="40" rx="10" fill="#7fd6c8"/>
      <rect x="27" y="20" width="10" height="12" rx="4" fill="#fff" opacity="0.9"/>
      <circle cx="30" cy="25" r="1.4" fill="#2b3550"/><circle cx="34" cy="25" r="1.4" fill="#2b3550"/>
      <path d="M29.6 28.2 q2.4 2 4.8 0" stroke="#2b3550" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="27.6" cy="28" r="1.3" fill="#f6a5c0"/><circle cx="36.4" cy="28" r="1.3" fill="#f6a5c0"/>
      <rect x="26" y="3" width="12" height="7" rx="3.5" fill="#b39af0"/>
      <rect x="26" y="47" width="12" height="6" rx="2" fill="#b39af0"/>
      <rect x="31" y="53" width="2" height="7" rx="1" fill="#9aa6b8"/>
    </g>
    <path d="M47 9.5c1.6-3.2 6.6-2.6 6.6 1.3 0 3.4-4.4 5.9-6.6 7.6-2.2-1.7-6.6-4.2-6.6-7.6 0-3.9 5-4.5 6.6-1.3z" fill="#9b7fe0"/>
  </g>
</svg>`;
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 14c4-8 17-6.5 17 3.3 0 8.7-11.3 15.2-17 19.6-5.7-4.4-17-10.9-17-19.6C15 7.5 28 6 32 14z" transform="translate(0 10)" fill="#000"/></svg>`;

const out = [
  ["public/icons/icon-192.png", pen("#ece5fb", false), 192],
  ["public/icons/icon-512.png", pen("#ece5fb", false), 512],
  ["public/icons/icon-maskable-512.png", pen("#ece5fb", true), 512],
  ["src/app/apple-icon.png", pen("#ece5fb", true), 180],
  ["src/app/icon.png", pen("none", false), 64],
  ["public/icons/badge-96.png", badge, 96],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, size] of out) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  writeFileSync(file, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }));
  console.log("ok", file);
}
await browser.close();
