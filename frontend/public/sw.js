// Guarda os arquivos do site para ele abrir sem internet.
const CACHE = "player-v1";

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const pagina = await fetch("/", { cache: "reload" });
      const html = await pagina.clone().text();
      const arquivos = [...html.matchAll(/(?:src|href)="(\/(?:assets\/|favicon)[^"]+)"/g)].map((m) => m[1]);
      await cache.put("/", pagina);
      await cache.addAll(arquivos);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome)));
      await self.clients.claim();
    })()
  );
});

async function paginaInicial(request) {
  const cache = await caches.open(CACHE);
  try {
    const resposta = await fetch(request);
    if (resposta.ok) await cache.put("/", resposta.clone());
    return resposta;
  } catch {
    return (await cache.match("/")) || Response.error();
  }
}

async function arquivoDoSite(request) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(request);
  if (guardado) return guardado;
  const resposta = await fetch(request);
  if (resposta.ok) await cache.put(request, resposta.clone());
  return resposta;
}

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/auth")) return;

  if (request.mode === "navigate") evento.respondWith(paginaInicial(request));
  else if (url.pathname.startsWith("/assets/") || url.pathname === "/favicon.svg") {
    evento.respondWith(arquivoDoSite(request));
  }
});
