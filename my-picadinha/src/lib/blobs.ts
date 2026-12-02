"use client";
/**
 * Cofre de fotos do aparelho (IndexedDB). Guarda as fotos tiradas sem internet até
 * serem enviadas, e mantém uma cópia para abrir a galeria rápido e offline.
 */
const DB = "my-picadinha";
const STORE = "fotos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = () => reject(tx.error);
  });
}

export const blobGet = (key: string) => run<Blob | undefined>("readonly", (s) => s.get(key)).catch(() => undefined);
export const blobPut = (key: string, blob: Blob) => run<void>("readwrite", (s) => s.put(blob, key));
export const blobDel = (key: string) => run<void>("readwrite", (s) => s.delete(key)).catch(() => undefined);
export const blobClear = () => run<void>("readwrite", (s) => s.clear()).catch(() => undefined);
