"use client";
/**
 * GUARDA DOS DADOS (funciona offline)
 *
 * Tudo que a amiga registra vai primeiro para o próprio celular (localStorage + IndexedDB)
 * e entra numa "fila de envio". Quando há internet, a fila é enviada ao Supabase.
 * Assim dá para registrar a picadinha no avião, na roça ou sem sinal. 💜
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PHOTO_BUCKET, isSupabaseConfigured, supa } from "./supabase";
import { blobClear, blobDel, blobGet, blobPut } from "./blobs";
import type { Entry, Injection, Meal, Profile, ProgressPhoto, Row, TableName, WeightEntry } from "./types";

export type Data = {
  profile: Profile | null;
  injections: Injection[];
  weights: WeightEntry[];
  photos: ProgressPhoto[];
  meals: Meal[];
  entries: Entry[];
};
const EMPTY: Data = { profile: null, injections: [], weights: [], photos: [], meals: [], entries: [] };
const TABLES: TableName[] = ["injections", "weights", "photos", "meals", "entries"];

type Op =
  | { t: "upsert"; table: TableName | "profiles"; row: Record<string, unknown> }
  | { t: "delete"; table: TableName; id: string }
  | { t: "upload"; path: string; type: string }
  | { t: "remove-file"; path: string };

type Status = "loading" | "signed-out" | "ready";

type Store = {
  status: Status;
  /** já tentou baixar os dados do servidor ao menos uma vez (ou não precisa) */
  loaded: boolean;
  demo: boolean;
  userId: string;
  email: string;
  data: Data;
  online: boolean;
  pending: number;
  syncError: string | null;
  saveProfile: (patch: Partial<Profile>) => void;
  upsert: <T extends Row>(table: TableName, row: T) => void;
  remove: (table: TableName, id: string) => void;
  saveFile: (path: string, blob: Blob) => Promise<void>;
  removeFile: (path: string) => void;
  fileUrl: (path: string) => Promise<string | null>;
  accessToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  sync: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fora do StoreProvider");
  return s;
}

/* ---------- memória do aparelho ---------- */
const key = (uid: string, what: "data" | "outbox") => `mp:${what}:${uid}`;
function readLocal<T>(k: string, fallback: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeLocal(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // memória cheia: segue funcionando nesta sessão
  }
}

function applyOp(d: Data, op: Op): Data {
  if (op.t === "upsert") {
    if (op.table === "profiles") return { ...d, profile: { ...(d.profile ?? {}), ...op.row } as Profile };
    const list = d[op.table] as Row[];
    const i = list.findIndex((r) => r.id === op.row.id);
    const next = i >= 0 ? list.map((r, j) => (j === i ? ({ ...r, ...op.row } as Row) : r)) : [...list, op.row as Row];
    return { ...d, [op.table]: next };
  }
  if (op.t === "delete") return { ...d, [op.table]: (d[op.table] as Row[]).filter((r) => r.id !== op.id) };
  return d;
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16));

export function StoreProvider({ children }: { children: ReactNode }) {
  const demo = !isSupabaseConfigured;
  const [status, setStatus] = useState<Status>("loading");
  const [userId, setUserId] = useState(() => (isSupabaseConfigured ? "" : "demo"));
  const [email, setEmail] = useState("");
  const [data, setData] = useState<Data>(EMPTY);
  const [outbox, setOutbox] = useState<Op[]>([]);
  const [online, setOnline] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [firstSync, setFirstSync] = useState(false);
  const syncing = useRef(false);
  const urlCache = useRef(new Map<string, string>());

  /* login */
  useEffect(() => {
    const client = supa();
    if (!client) return; // modo demonstração: a "conta" é o próprio celular
    client.auth.getSession().then(({ data: s }) => {
      if (s.session) {
        setUserId(s.session.user.id);
        setEmail(s.session.user.email ?? "");
      } else setStatus("signed-out");
    });
    const { data: sub } = client.auth.onAuthStateChange((_e, session) => {
      if (session) {
        setUserId(session.user.id);
        setEmail(session.user.email ?? "");
      } else {
        setUserId("");
        setStatus("signed-out");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /* carrega o que está no aparelho assim que sabemos quem é */
  useEffect(() => {
    if (!userId) return;
    const local = readLocal<Data>(key(userId, "data"), EMPTY);
    const box = readLocal<Op[]>(key(userId, "outbox"), []);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dados do aparelho só existem no navegador
    setData({ ...EMPTY, ...local });
    setOutbox(box);
    setStatus("ready");
  }, [userId]);

  /* salva no aparelho a cada mudança */
  useEffect(() => {
    if (status === "ready" && userId) writeLocal(key(userId, "data"), data);
  }, [data, status, userId]);
  useEffect(() => {
    if (status === "ready" && userId) writeLocal(key(userId, "outbox"), outbox);
  }, [outbox, status, userId]);

  /* internet ligada/desligada */
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const enqueue = useCallback((ops: Op[]) => {
    setData((d) => ops.reduce(applyOp, d));
    setOutbox((b) => [...b, ...ops]);
  }, []);

  /** Envia a fila e depois baixa tudo do servidor (o servidor é a fonte da verdade) */
  const sync = useCallback(async () => {
    const client = supa();
    if (!client || !userId || syncing.current || !navigator.onLine) {
      if (demo) setOutbox([]);
      if (!syncing.current) setFirstSync(true);
      return;
    }
    syncing.current = true;
    try {
      let box = readLocal<Op[]>(key(userId, "outbox"), []);
      while (box.length) {
        const op = box[0];
        let error: { message: string } | null = null;
        if (op.t === "upsert") error = (await client.from(op.table).upsert(op.row)).error;
        else if (op.t === "delete") error = (await client.from(op.table).delete().eq("id", op.id)).error;
        else if (op.t === "upload") {
          const blob = await blobGet(op.path);
          if (blob) error = (await client.storage.from(PHOTO_BUCKET).upload(op.path, blob, { contentType: op.type, upsert: true })).error;
        } else if (op.t === "remove-file") error = (await client.storage.from(PHOTO_BUCKET).remove([op.path])).error;
        if (error) throw new Error(error.message);
        box = box.slice(1);
        writeLocal(key(userId, "outbox"), box);
        setOutbox(box);
      }
      const results = await Promise.all([
        client.from("profiles").select("*").eq("id", userId).maybeSingle(),
        ...TABLES.map((t) => client.from(t).select("*").eq("user_id", userId)),
      ]);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw new Error(failed.error.message);
      const fresh: Data = {
        profile: (results[0].data as Profile | null) ?? null,
        injections: results[1].data as Injection[],
        weights: results[2].data as WeightEntry[],
        photos: results[3].data as ProgressPhoto[],
        meals: results[4].data as Meal[],
        entries: results[5].data as Entry[],
      };
      // o que foi registrado durante o envio continua por cima
      const stillPending = readLocal<Op[]>(key(userId, "outbox"), []);
      setData(stillPending.reduce(applyOp, fresh));
      setSyncError(null);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : String(e));
    } finally {
      syncing.current = false;
      setFirstSync(true);
    }
  }, [userId, demo]);

  useEffect(() => {
    if (status !== "ready") return;
    if (online) void sync(); // eslint-disable-line react-hooks/set-state-in-effect -- sincroniza ao abrir e ao voltar a internet
    const onVisible = () => document.visibilityState === "visible" && void sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [status, online, sync]);

  // envia logo depois de cada registro
  useEffect(() => {
    if (outbox.length && online && status === "ready") {
      const t = setTimeout(() => void sync(), 400);
      return () => clearTimeout(t);
    }
  }, [outbox.length, online, status, sync]);

  const value = useMemo<Store>(() => {
    const client = supa();
    return {
      status,
      loaded: firstSync || Boolean(data.profile),
      demo,
      userId,
      email,
      data,
      online,
      pending: outbox.length,
      syncError,
      sync,
      saveProfile: (patch) => enqueue([{ t: "upsert", table: "profiles", row: { ...data.profile, ...patch, id: userId, updated_at: new Date().toISOString() } }]),
      upsert: (table, row) => enqueue([{ t: "upsert", table, row: { ...row, user_id: userId } as Record<string, unknown> }]),
      remove: (table, id) => enqueue([{ t: "delete", table, id }]),
      saveFile: async (path, blob) => {
        await blobPut(path, blob);
        urlCache.current.delete(path);
        enqueue([{ t: "upload", path, type: blob.type || "image/jpeg" }]);
      },
      removeFile: (path) => {
        void blobDel(path);
        enqueue([{ t: "remove-file", path }]);
      },
      fileUrl: async (path) => {
        const cached = urlCache.current.get(path);
        if (cached) return cached;
        let blob = await blobGet(path);
        if (!blob && client && navigator.onLine) {
          const { data: file } = await client.storage.from(PHOTO_BUCKET).download(path);
          if (file) {
            blob = file;
            void blobPut(path, file); // guarda no aparelho para abrir offline
          }
        }
        if (!blob) return null;
        const url = URL.createObjectURL(blob);
        urlCache.current.set(path, url);
        return url;
      },
      accessToken: async () => (client ? ((await client.auth.getSession()).data.session?.access_token ?? null) : null),
      signOut: async () => {
        await client?.auth.signOut();
        // limpa tudo deste aparelho (dados, fila, trava das fotos)
        Object.keys(localStorage)
          .filter((k) => k.startsWith("mp:"))
          .forEach((k) => localStorage.removeItem(k));
        await blobClear();
        setData(EMPTY);
        if (!client) window.location.replace(window.location.origin);
      },
      deleteAccount: async () => {
        if (client) {
          const token = (await client.auth.getSession()).data.session?.access_token;
          const res = await fetch("/api/conta/apagar", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
          if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Não deu para apagar agora.");
          await client.auth.signOut();
        }
        Object.keys(localStorage)
          .filter((k) => k.startsWith("mp:"))
          .forEach((k) => localStorage.removeItem(k));
        await blobClear();
        setData(EMPTY);
        window.location.replace(window.location.origin);
      },
    };
  }, [status, firstSync, demo, userId, email, data, online, outbox.length, syncError, sync, enqueue]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Perfil com valores padrão, para telas que precisam de todos os campos */
export function defaultProfile(id: string): Profile {
  return {
    id,
    nickname: "",
    avatar_path: null,
    age: null,
    height_cm: null,
    start_weight: null,
    goal_weight: null,
    objective: "emagrecer",
    start_date: null,
    duration_months: 13,
    medication: "Mounjaro",
    injection_weekday: 1,
    injection_time: "20:00",
    current_dose: 2.5,
    next_dose_prescribed: null,
    next_dose_note: null,
    second_reminder_hours: 3,
    photo_reminder_weeks: 0,
    timezone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "America/Sao_Paulo",
    blur_faces: true,
    watermark: true,
    water_goal_ml: 2000,
    protein_goal_g: null,
  };
}
