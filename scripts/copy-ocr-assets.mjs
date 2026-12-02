/**
 * Copia os arquivos do leitor de OCR (Tesseract) para public/ocr,
 * para o app servir tudo sozinho, sem depender de sites de terceiros.
 * Roda automaticamente depois do "npm install" e antes do "npm run build".
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));
const out = join(process.cwd(), "public", "ocr");
mkdirSync(join(out, "lang"), { recursive: true });

const files = [
  [join(pkgDir("tesseract.js"), "dist", "worker.min.js"), join(out, "worker.min.js")],
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"].map((f) => [
    join(pkgDir("tesseract.js-core"), f),
    join(out, f),
  ]),
  [join(pkgDir("@tesseract.js-data/por"), "4.0.0_best_int", "por.traineddata.gz"), join(out, "lang", "por.traineddata.gz")],
];
for (const [from, to] of files) copyFileSync(from, to);
console.log(`OCR: ${files.length} arquivos copiados para public/ocr`);
