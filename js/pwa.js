/* =========================================================
   REAL TURISMO — pwa.js
   Instalação do painel como aplicativo e aviso sem internet
   ========================================================= */

const avisoOffline = document.getElementById("aviso-offline");
const botaoInstalar = document.getElementById("botao-instalar");
let pedidoInstalacao = null;

if ("serviceWorker" in navigator) {
  // O escopo limita o service worker ao painel: o site público não muda.
  navigator.serviceWorker
    .register("sw.js", { scope: "./admin.html" })
    .catch((erro) => console.error("Service worker não registrado:", erro));
}

const mostrarConexao = () => {
  avisoOffline.hidden = navigator.onLine;
};

window.addEventListener("online", mostrarConexao);
window.addEventListener("offline", mostrarConexao);
mostrarConexao();

window.addEventListener("beforeinstallprompt", (evento) => {
  evento.preventDefault();
  pedidoInstalacao = evento;
  botaoInstalar.hidden = false;
});

botaoInstalar.addEventListener("click", async () => {
  if (!pedidoInstalacao) {
    return;
  }
  botaoInstalar.hidden = true;
  await pedidoInstalacao.prompt();
  pedidoInstalacao = null;
});

window.addEventListener("appinstalled", () => {
  botaoInstalar.hidden = true;
});
