/*
 * Service worker do Nurse Study (permite instalar o app no celular).
 * Estratégia simples: sempre busca na internet; se estiver sem internet,
 * mostra uma página amigável de "sem conexão".
 */
const CACHE = "nurse-study-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE_URL, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return; // só páginas; o resto segue normal
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});
