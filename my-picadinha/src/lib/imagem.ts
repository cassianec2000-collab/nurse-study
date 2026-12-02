"use client";
/**
 * Ferramentas de imagem (tudo acontece no próprio celular):
 * diminuir o tamanho, borrar o rosto ANTES de salvar e montar a imagem de comparação.
 */

export type Circle = { x: number; y: number; r: number }; // relativos: x,y em 0–1; r em fração da largura

export async function loadBitmap(src: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(src, { imageOrientation: "from-image" });
    } catch {
      // alguns navegadores não aceitam a opção
    }
  }
  const url = URL.createObjectURL(src);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

const dims = (img: ImageBitmap | HTMLImageElement) => ({ w: "naturalWidth" in img ? img.naturalWidth : img.width, h: "naturalHeight" in img ? img.naturalHeight : img.height });

/** Desenha a imagem num canvas com no máximo `max` pixels no maior lado */
export function toCanvas(img: ImageBitmap | HTMLImageElement, max = 1600): HTMLCanvasElement {
  const { w, h } = dims(img);
  const scale = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function canvasBlob(c: HTMLCanvasElement, quality = 0.85): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Não deu para gerar a imagem."))), "image/jpeg", quality));
}

export async function shrink(file: Blob, max = 1600, quality = 0.85): Promise<Blob> {
  return canvasBlob(toCanvas(await loadBitmap(file), max), quality);
}

export async function toDataUrl(file: Blob, max = 1024): Promise<string> {
  return toCanvas(await loadBitmap(file), max).toDataURL("image/jpeg", 0.8);
}

/** Borra (pixelado + desfoque) os círculos, direto nos pixels: o rosto original não é salvo */
export function blurCircles(c: HTMLCanvasElement, circles: Circle[]) {
  const ctx = c.getContext("2d")!;
  for (const k of circles) {
    const cx = k.x * c.width;
    const cy = k.y * c.height;
    const r = k.r * c.width;
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const w = Math.min(c.width - x0, Math.ceil(r * 2));
    const h = Math.min(c.height - y0, Math.ceil(r * 2));
    if (w <= 0 || h <= 0) continue;
    // 1) pixelado forte
    const tiny = document.createElement("canvas");
    tiny.width = Math.max(1, Math.round(w / 18));
    tiny.height = Math.max(1, Math.round(h / 18));
    tiny.getContext("2d")!.drawImage(c, x0, y0, w, h, 0, 0, tiny.width, tiny.height);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 1.2, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    if ("filter" in ctx) ctx.filter = `blur(${Math.max(4, Math.round(r / 6))}px)`;
    ctx.drawImage(tiny, 0, 0, tiny.width, tiny.height, x0 - r * 0.1, y0 - r * 0.1, w + r * 0.2, h + r * 0.2);
    ctx.restore();
  }
}

/** Tenta achar rostos com o detector do próprio navegador (quando existe). */
export async function detectFaces(c: HTMLCanvasElement): Promise<Circle[] | null> {
  const FD = (window as unknown as { FaceDetector?: new (o?: object) => { detect: (s: CanvasImageSource) => Promise<{ boundingBox: DOMRectReadOnly }[]> } }).FaceDetector;
  if (!FD) return null;
  try {
    const faces = await new FD({ fastMode: true, maxDetectedFaces: 3 }).detect(c);
    return faces.map((f) => {
      const b = f.boundingBox;
      return { x: (b.x + b.width / 2) / c.width, y: (b.y + b.height / 2) / c.height, r: (Math.max(b.width, b.height) * 0.75) / c.width };
    });
  } catch {
    return null;
  }
}

/** Posição da cabeça na silhueta-guia (fotos tiradas com a guia) ou um palpite para fotos da galeria */
export const HEAD_GUIDE: Circle = { x: 0.5, y: 0.13, r: 0.12 };

/** Recorta no formato 3:4 (retrato), centralizado */
function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const ratio = w / h;
  let sw = img.width;
  let sh = img.width / ratio;
  if (sh > img.height) {
    sh = img.height;
    sw = img.height * ratio;
  }
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/** Monta a imagem "antes e depois" para salvar no celular */
export async function composeComparison(opts: {
  before: Blob;
  after: Blob;
  beforeLabel: string;
  afterLabel: string;
  summary: string;
  watermark: boolean;
}): Promise<Blob> {
  const [a, b] = await Promise.all([loadBitmap(opts.before), loadBitmap(opts.after)]);
  const W = 1200;
  const half = W / 2;
  const H = 800;
  const footer = 150;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H + footer;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  drawCover(ctx, toCanvas(a, 1600), 0, 0, half - 3, H);
  drawCover(ctx, toCanvas(b, 1600), half + 3, 0, half - 3, H);

  const font = "ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";
  const pill = (text: string, x: number, color: string) => {
    ctx.font = `700 30px ${font}`;
    const w = ctx.measureText(text).width + 40;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, H - 70, w, 52, 26);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(text, x, H - 34);
  };
  pill(opts.beforeLabel, half / 2, "rgba(111,82,194,0.9)");
  pill(opts.afterLabel, half + half / 2, "rgba(31,138,123,0.9)");

  ctx.fillStyle = "#24324a";
  ctx.textAlign = "center";
  ctx.font = `800 38px ${font}`;
  ctx.fillText(opts.summary, W / 2, H + (opts.watermark ? 62 : 88));
  if (opts.watermark) {
    ctx.font = `700 28px ${font}`;
    ctx.fillStyle = "#9b7fe0";
    ctx.fillText("💉 My Picadinha 💜", W / 2, H + 118);
  }
  return canvasBlob(c, 0.9);
}

/** Abre o "compartilhar/salvar" do celular; se não der, baixa o arquivo */
export async function shareOrDownload(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
