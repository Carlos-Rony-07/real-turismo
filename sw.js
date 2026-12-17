/* =========================================================
   REAL TURISMO — sw.js (service worker do painel)
   Busca primeiro na internet; a cópia salva só é usada sem conexão.
   Os dados da planilha nunca são guardados.
   ========================================================= */

const CACHE = "painel-real-turismo-v1";

const ARQUIVOS = [
  "admin.html",
  "manifest.webmanifest",
  "css/admin.css",
  "js/admin.js",
  "js/despesas.js",
  "js/acoes-viagem.js",
  "js/calendario.js",
  "js/clientes.js",
  "js/pwa.js",
  "img/image.png",
  "img/icone-192.png",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(
          nomes
            .filter(
              (nome) =>
                nome.startsWith("painel-real-turismo-") && nome !== CACHE,
            )
            .map((nome) => caches.delete(nome)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const buscar = async (pedido) => {
  const cache = await caches.open(CACHE);
  try {
    const resposta = await fetch(pedido, { cache: "no-cache" });
    if (resposta.ok) {
      await cache.put(pedido, resposta.clone());
    }
    return resposta;
  } catch (erro) {
    const salva = await cache.match(pedido, { ignoreSearch: true });
    if (salva) {
      return salva;
    }
    throw erro;
  }
};

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  const mesmoSite = new URL(pedido.url).origin === self.location.origin;
  if (pedido.method === "GET" && mesmoSite) {
    evento.respondWith(buscar(pedido));
  }
});
