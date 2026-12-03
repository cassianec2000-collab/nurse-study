// Gera os ícones do app (PNG) a partir do desenho da seringuinha. Rode: node scripts/gerar-icones.mjs
// (o mesmo desenho está em src/components/logo.tsx; se mudar um, mude o outro)
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const req = createRequire(execSync("npm root -g").toString().trim() + "/");
const { chromium } = req("playwright");

const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -3c2-4 9-3.4 9 1.6 0 4.4-5.8 7.6-9 10-3.2-2.4-9-5.6-9-10 0-5 7-5.6 9-1.6z" fill="${c}"/>`;
const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 L2.5 -2.5 L10 0 L2.5 2.5 L0 10 L-2.5 2.5 L-10 0 L-2.5 -2.5 Z" fill="${c}"/>`;
const syringe = (scale) => `
<g transform="translate(50 52) rotate(32) scale(${scale}) translate(-50 -50)">
  <rect x="45.5" y="-8" width="9" height="26" rx="3" fill="#ff8fb8"/>
  <rect x="35" y="-12" width="30" height="7" rx="3.5" fill="#ff8fb8"/>
  <rect x="27" y="16" width="46" height="7" rx="3.5" fill="#9b7fe0"/>
  <rect x="35" y="20" width="30" height="62" rx="9" fill="#7fe0d0" stroke="#2b3550" stroke-width="2.5"/>
  <rect x="37.5" y="58" width="25" height="21.5" rx="7" fill="#b39af0" opacity="0.85"/>
  <g stroke="#2b3550" stroke-width="2" stroke-linecap="round" opacity="0.5">
    <line x1="58" y1="28" x2="62" y2="28"/><line x1="56" y1="64" x2="62" y2="64"/><line x1="58" y1="70" x2="62" y2="70"/><line x1="56" y1="76" x2="62" y2="76"/>
  </g>
  <rect x="39.5" y="25" width="3.5" height="14" rx="1.75" fill="#fff" opacity="0.7"/>
  <circle cx="44" cy="44" r="4" fill="#2b3550"/><circle cx="45.5" cy="42.5" r="1.6" fill="#fff"/><circle cx="43" cy="45.5" r=".8" fill="#fff"/>
  <circle cx="56" cy="44" r="4" fill="#2b3550"/><circle cx="57.5" cy="42.5" r="1.6" fill="#fff"/><circle cx="55" cy="45.5" r=".8" fill="#fff"/>
  <path d="M46.5 50 q3.5 3.5 7 0" stroke="#2b3550" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="41" cy="51" rx="3.2" ry="2.2" fill="#ff7fa8" opacity="0.8"/><ellipse cx="59" cy="51" rx="3.2" ry="2.2" fill="#ff7fa8" opacity="0.8"/>
  <path d="M42 81 h16 l-3.5 8 h-9 z" fill="#ff9d4d" stroke="#2b3550" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="48.7" y="89" width="2.6" height="15" rx="1.3" fill="#9aa6b8"/>
</g>`;
const bg = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde2ea"/><stop offset="1" stop-color="#ece5fb"/></linearGradient></defs>`;
// ícone com fundo (tela inicial). "maskable": desenho menor, porque o Android corta as bordas
const icon = (rounded, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bg}
  <rect width="100" height="100" rx="${rounded ? 22 : 0}" fill="url(#bg)"/>
  <g transform="translate(50 50) scale(${rounded ? 1 : 0.8}) translate(-50 -50)">
    ${syringe(scale)}${heart(22, 78, 0.85, "#ff5c8a")}${heart(80, 22, 0.55, "#9b7fe0")}${star(18, 22, 0.55, "#fff")}
  </g></svg>`;
const plain = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${syringe(0.78)}${heart(20, 80, 0.85, "#ff5c8a")}${heart(82, 18, 0.55, "#9b7fe0")}</svg>`;
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 14c4-8 17-6.5 17 3.3 0 8.7-11.3 15.2-17 19.6-5.7-4.4-17-10.9-17-19.6C15 7.5 28 6 32 14z" transform="translate(0 10)" fill="#000"/></svg>`;

const out = [
  ["public/icons/icon-192.png", icon(true, 0.7), 192],
  ["public/icons/icon-512.png", icon(true, 0.7), 512],
  ["public/icons/icon-maskable-512.png", icon(false, 0.7), 512],
  ["src/app/apple-icon.png", icon(false, 0.7), 180],
  ["src/app/icon.png", plain, 64],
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
