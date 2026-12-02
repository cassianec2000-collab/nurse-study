"use client";
/**
 * LEITURA DOS ARQUIVOS NO NAVEGADOR (grátis, sem servidor e sem IA)
 * - PDF com texto: lido direto com o pdf.js.
 * - PDF escaneado e fotos: OCR em português com o Tesseract.
 * - Slides (.pptx) e Word (.docx): abrimos o "zip" do Office e pegamos o texto.
 * - Texto (.txt/.md): lido direto.
 *
 * As bibliotecas pesadas só são baixadas quando alguém envia um arquivo.
 */
import { MAX_OCR_PAGES, cleanText, detectKind, officeXmlToText, sortSlidePaths, type MaterialKind } from "./rules";

export type Progress = { step: string; pct: number };
export type Extracted = { kind: MaterialKind; text: string; pages: number; ocrPages: number };

type OcrWorker = { recognize: (img: HTMLCanvasElement | File | Blob) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> };

/** Cria o leitor de OCR em português (baixa ~5 MB do próprio app na primeira vez; depois o navegador guarda) */
async function createOcr(onProgress: (p: Progress) => void, base: number, span: number): Promise<OcrWorker> {
  const { createWorker } = await import("tesseract.js");
  onProgress({ step: "Preparando a leitura de imagem…", pct: base });
  return (await createWorker("por", 1, {
    // Arquivos servidos pelo próprio app (pasta public/ocr)
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr/lang",
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress({ step: "Lendo a imagem (OCR)…", pct: base + span * m.progress });
    },
  })) as unknown as OcrWorker;
}

/** Diminui fotos muito grandes (fotos de celular de 12 MP deixam o OCR lento) */
async function downscale(file: File, maxSide = 2400): Promise<HTMLCanvasElement | File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas;
  } catch {
    return file;
  }
}

async function readPdf(file: File, onProgress: (p: Progress) => void): Promise<Extracted> {
  // Versão "legacy" do pdf.js: funciona também em iPhones e Androids mais antigos
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const texts: string[] = [];
  const scanned: number[] = [];

  for (let n = 1; n <= doc.numPages; n++) {
    onProgress({ step: `Lendo página ${n} de ${doc.numPages}…`, pct: (n / doc.numPages) * 50 });
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let line = "";
    const out: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        out.push(line);
        line = "";
      }
    }
    out.push(line);
    const pageText = out.join("\n").trim();
    texts[n - 1] = pageText;
    // Página com quase nenhum texto = provavelmente escaneada (é uma imagem)
    if (pageText.replace(/\s/g, "").length < 25) scanned.push(n);
  }

  let ocrPages = 0;
  if (scanned.length > 0) {
    const toRead = scanned.slice(0, MAX_OCR_PAGES);
    const ocr = await createOcr(onProgress, 50, 0);
    try {
      for (let i = 0; i < toRead.length; i++) {
        const n = toRead[i];
        onProgress({ step: `Página escaneada ${i + 1} de ${toRead.length}: lendo com OCR…`, pct: 50 + (i / toRead.length) * 50 });
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
        const { data } = await ocr.recognize(canvas);
        texts[n - 1] = data.text;
        ocrPages++;
        canvas.width = canvas.height = 0; // libera memória
      }
    } finally {
      await ocr.terminate();
    }
  }
  await task.destroy(); // libera o leitor de PDF
  return { kind: "pdf", text: cleanText(texts.map((t, i) => `[Página ${i + 1}]\n${t}`).join("\n\n")), pages: texts.length, ocrPages };
}

async function readImage(file: File, onProgress: (p: Progress) => void): Promise<Extracted> {
  const ocr = await createOcr(onProgress, 5, 90);
  try {
    const { data } = await ocr.recognize(await downscale(file));
    return { kind: "foto", text: cleanText(data.text), pages: 1, ocrPages: 1 };
  } finally {
    await ocr.terminate();
  }
}

async function readOffice(file: File, kind: "slides" | "documento", onProgress: (p: Progress) => void): Promise<Extracted> {
  const JSZip = (await import("jszip")).default;
  onProgress({ step: "Abrindo o arquivo…", pct: 20 });
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  if (kind === "documento") {
    const xml = await zip.file("word/document.xml")?.async("string");
    if (!xml) throw new Error("Não encontrei o texto deste documento.");
    return { kind, text: cleanText(officeXmlToText(xml, "w")), pages: 1, ocrPages: 0 };
  }
  const slides = sortSlidePaths(Object.keys(zip.files));
  const parts: string[] = [];
  for (let i = 0; i < slides.length; i++) {
    onProgress({ step: `Lendo slide ${i + 1} de ${slides.length}…`, pct: 20 + (i / slides.length) * 80 });
    const xml = await zip.file(slides[i])!.async("string");
    parts.push(`[Slide ${i + 1}]\n${officeXmlToText(xml, "a")}`);
  }
  return { kind, text: cleanText(parts.join("\n\n")), pages: slides.length, ocrPages: 0 };
}

/** Lê qualquer arquivo aceito e devolve o texto. Lança um erro com mensagem amigável se falhar. */
export async function extractText(file: File, onProgress: (p: Progress) => void = () => {}): Promise<Extracted> {
  const kind = detectKind(file.name, file.type);
  if (!kind) throw new Error("Formato não suportado.");
  try {
    if (kind === "pdf") return await readPdf(file, onProgress);
    if (kind === "foto") return await readImage(file, onProgress);
    if (kind === "slides" || kind === "documento") return await readOffice(file, kind, onProgress);
    return { kind, text: cleanText(await file.text()), pages: 1, ocrPages: 0 };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/password/i.test(msg)) throw new Error("Este PDF tem senha. Tire a senha e envie de novo.");
    if (/Invalid PDF|corrupt/i.test(msg)) throw new Error("Este PDF parece corrompido. Tente baixar de novo.");
    if (/fetch|network|Failed to load/i.test(msg)) throw new Error("Não consegui baixar o leitor de imagens. Confira sua internet.");
    throw new Error(msg ? `Não consegui ler este arquivo. (Detalhe técnico: ${msg.slice(0, 140)})` : "Não consegui ler este arquivo.");
  }
}
