"use client";
/**
 * ENVIO DE MATERIAIS
 * 1) a estudante escolhe/arrasta arquivos ou tira uma foto;
 * 2) o navegador lê o texto (com OCR quando precisa);
 * 3) o arquivo original vai para a pasta privada dela no Supabase e o texto para o banco.
 * No modo demonstração, só lê e mostra o resultado (não salva).
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CircleAlert, CircleCheck, FileText, LoaderCircle, Upload, X } from "lucide-react";
import { Card, btn, cx } from "./ui";
import { DISCIPLINES } from "@/lib/sample-data";
import { refreshMaterials } from "@/lib/actions";
import {
  ACCEPT,
  MAX_FILE_MB,
  MAX_USER_STORAGE_MB,
  detectKind,
  formatBytes,
  safeStorageName,
  suggestDiscipline,
  titleFromFileName,
  unsupportedMessage,
} from "@/lib/materials/rules";

type Item = {
  id: string;
  name: string;
  size: number;
  state: "fila" | "lendo" | "enviando" | "pronto" | "erro";
  step: string;
  pct: number;
  message?: string;
  preview?: string;
  discipline?: string;
};

const AUTO = "auto";

export function MaterialUploader({ demo, usedBytes, defaultDiscipline }: { demo: boolean; usedBytes: number; defaultDiscipline?: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [discipline, setDiscipline] = useState(defaultDiscipline ?? AUTO);
  const [topic, setTopic] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const used = useRef(usedBytes);
  const busy = items.some((i) => i.state === "lendo" || i.state === "enviando" || i.state === "fila");

  const patch = (id: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i)));

  async function processFile(file: File, id: string) {
    const fail = (message: string) => patch(id, { state: "erro", message, step: "" });

    if (!detectKind(file.name, file.type)) return fail(unsupportedMessage(file.name));
    if (file.size > MAX_FILE_MB * 1024 * 1024) return fail(`Arquivo maior que ${MAX_FILE_MB} MB. Tente dividir o PDF ou comprimir.`);
    if (used.current + file.size > MAX_USER_STORAGE_MB * 1024 * 1024) {
      return fail(`Seu espaço de ${MAX_USER_STORAGE_MB} MB acabou. Apague materiais antigos para liberar espaço.`);
    }

    // 1) Ler o texto
    patch(id, { state: "lendo", step: "Começando…", pct: 2 });
    let extracted;
    try {
      const { extractText } = await import("@/lib/materials/extract");
      extracted = await extractText(file, (p) => patch(id, { step: p.step, pct: Math.max(2, Math.min(95, p.pct)) }));
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Não consegui ler este arquivo.");
    }
    const chosen = discipline === AUTO ? (suggestDiscipline(extracted.text) ?? "Fundamentos") : discipline;
    const preview = extracted.text.slice(0, 280) || "(não encontrei texto neste arquivo)";

    if (demo) {
      return patch(id, {
        state: "pronto",
        pct: 100,
        step: "",
        discipline: chosen,
        preview,
        message: `Li ${extracted.text.length.toLocaleString("pt-BR")} caracteres${extracted.ocrPages ? ` (${extracted.ocrPages} com OCR)` : ""} · iria para ${chosen}. Modo demonstração: não foi salvo.`,
      });
    }

    // 2) Enviar o arquivo original e salvar o texto
    patch(id, { state: "enviando", step: "Guardando na sua conta…", pct: 96 });
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return fail("Sua sessão expirou. Entre de novo.");

      const path = `${auth.user.id}/${crypto.randomUUID()}-${safeStorageName(file.name)}`;
      const up = await supabase.storage.from("materiais").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (up.error) {
        const m = up.error.message;
        if (/bucket not found/i.test(m)) return fail("A pasta de arquivos não existe no Supabase. Rode o script 0002 no Editor SQL.");
        if (/row-level security|policy|unauthorized/i.test(m)) return fail("O Supabase recusou o envio (permissão). Rode o script 0002 no Editor SQL.");
        if (/mime|type.*not supported/i.test(m)) return fail("O Supabase não aceitou este tipo de arquivo. Tente salvar como PDF.");
        if (/size|too large|exceeded/i.test(m)) return fail(`Arquivo grande demais (máximo ${MAX_FILE_MB} MB).`);
        return fail(`Não consegui enviar o arquivo. (Detalhe técnico: ${m.slice(0, 140)})`);
      }

      const ins = await supabase.from("materials").insert({
        user_id: auth.user.id,
        title: titleFromFileName(file.name),
        kind: extracted.kind,
        discipline: chosen,
        topic: topic.trim().slice(0, 80),
        storage_path: path,
        size_bytes: file.size,
        page_count: extracted.pages,
        ocr_pages: extracted.ocrPages,
        text_content: extracted.text,
      });
      if (ins.error) {
        await supabase.storage.from("materiais").remove([path]); // desfaz o envio
        const m = ins.error.message;
        if (/limite_de_espaco/.test(m)) return fail(`Seu espaço de ${MAX_USER_STORAGE_MB} MB acabou.`);
        if (/relation .*materials.* does not exist|Could not find the table/i.test(m)) return fail("A tabela de materiais não existe no Supabase. Rode o script 0002 no Editor SQL.");
        return fail(`Não consegui salvar o material. (Detalhe técnico: ${m.slice(0, 140)})`);
      }
      used.current += file.size;
      patch(id, {
        state: "pronto",
        pct: 100,
        step: "",
        discipline: chosen,
        preview,
        message: extracted.text ? `Pronto para estudar · ${chosen}` : `Salvo em ${chosen}, mas não encontrei texto. O tutor não vai conseguir usar este arquivo.`,
      });
    } catch (e) {
      fail(`Algo deu errado ao salvar. (Detalhe técnico: ${e instanceof Error ? e.message.slice(0, 140) : "desconhecido"})`);
    }
  }

  async function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (!files.length) return;
    const newItems: Item[] = files.map((f) => ({ id: crypto.randomUUID(), name: f.name, size: f.size, state: "fila", step: "Na fila…", pct: 0 }));
    setItems((list) => [...newItems, ...list]);
    // Um de cada vez, para não travar o celular
    for (let i = 0; i < files.length; i++) await processFile(files[i], newItems[i].id);
    if (!demo) {
      await refreshMaterials();
      router.refresh();
    }
  }

  return (
    <Card className="p-0">
      {/* Onde guardar */}
      <div className="grid gap-3 border-b border-line p-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Disciplina</span>
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
          >
            <option value={AUTO}>✨ Descobrir pelo conteúdo</option>
            {DISCIPLINES.map((d) => (
              <option key={d.slug} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Tema (opcional)</span>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={80}
            placeholder="Ex.: Antimicrobianos"
            className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
          />
        </label>
      </div>

      {/* Área de soltar arquivos */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cx(
          "m-5 rounded-3xl border-2 border-dashed p-6 text-center transition",
          dragging ? "border-primary bg-primary-soft" : "border-primary/40 bg-primary-soft/40",
        )}
      >
        <div className="flex flex-col items-center gap-3">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-surface text-primary-text shadow-soft">
            <Upload size={30} aria-hidden />
          </span>
          <div>
            <p className="font-display text-xl font-semibold">Arraste seus arquivos para cá</p>
            <p className="text-muted">PDF, foto, slides (.pptx), Word (.docx) ou texto. Leio até PDF escaneado e foto de caderno.</p>
            <p className="mt-1 text-xs text-muted">
              Até {MAX_FILE_MB} MB por arquivo · {formatBytes(usedBytes)} de {MAX_USER_STORAGE_MB} MB usados
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => fileInput.current?.click()} className={btn.primary}>
              <Upload size={18} aria-hidden /> Escolher arquivos
            </button>
            <button type="button" onClick={() => cameraInput.current?.click()} className={btn.ghost}>
              <Camera size={18} aria-hidden /> Tirar foto
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            aria-label="Escolher arquivos"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Tirar foto"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {/* Fila de envio */}
      {items.length > 0 && (
        <ul className="space-y-2 px-5 pb-5" aria-live="polite" aria-label="Arquivos sendo processados">
          {items.map((item) => (
            <li key={item.id} className="rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center gap-3">
                <span
                  className={cx(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    item.state === "pronto" ? "bg-teal text-teal-strong" : item.state === "erro" ? "bg-pink text-pink-strong" : "bg-primary-soft text-primary-text",
                  )}
                  aria-hidden
                >
                  {item.state === "pronto" ? <CircleCheck size={18} /> : item.state === "erro" ? <CircleAlert size={18} /> : item.state === "fila" ? <FileText size={18} /> : <LoaderCircle size={18} className="animate-spin" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  <span className="block text-sm text-muted">
                    {formatBytes(item.size)}
                    {item.step && ` · ${item.step}`}
                  </span>
                </span>
                {(item.state === "pronto" || item.state === "erro") && (
                  <button type="button" onClick={() => setItems((l) => l.filter((i) => i.id !== item.id))} className="rounded-lg p-1.5 text-muted hover:bg-surface" aria-label="Tirar da lista">
                    <X size={16} />
                  </button>
                )}
              </div>
              {(item.state === "lendo" || item.state === "enviando") && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={Math.round(item.pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso de ${item.name}`}>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#9b7cf0] to-[#e27fae] transition-all" style={{ width: `${item.pct}%` }} />
                </div>
              )}
              {item.message && <p className={cx("mt-2 text-sm", item.state === "erro" ? "text-pink-strong" : "text-teal-strong")}>{item.message}</p>}
              {item.preview && item.state === "pronto" && (
                <p className="mt-2 line-clamp-3 rounded-xl bg-surface p-2 text-xs text-muted">{item.preview}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {busy && <p className="px-5 pb-5 text-xs text-muted">Pode continuar usando o app, mas não feche esta página até terminar.</p>}
    </Card>
  );
}
