/* =========================================================
   REAL TURISMO — admin.js (Etapa 2: login e teste do ping)
   ========================================================= */

// ===== CONFIGURAÇÃO (nenhum dos dois é segredo) =====
const CONFIG = {
  clientId:
    "683303333429-1k7upoe6tf828vjtvscj6o4gapcaeult.apps.googleusercontent.com",
  urlScript:
    "https://script.google.com/macros/s/AKfycbw6IZfaDumEr0kVjduB6VNR6R_fVPOEQfIPFkQ0_VNgulZkNPsRPikegdSbm2rLBNKH/exec",
};

// O token do Google fica só na memória (some ao recarregar a página)
let token = "";

const telaLogin = document.getElementById("tela-login");
const telaPainel = document.getElementById("tela-painel");
const avisoLogin = document.getElementById("aviso-login");
const nomeUsuario = document.getElementById("nome-usuario");
const emailUsuario = document.getElementById("email-usuario");
const botaoPing = document.getElementById("botao-ping");
const botaoSair = document.getElementById("botao-sair");
const resultadoPing = document.getElementById("resultado-ping");

const MENSAGENS_ERRO = {
  nao_autorizado:
    "Este e-mail não tem permissão, ou o login venceu. Entre de novo.",
  pedido_invalido: "O pedido enviado ao script estava inválido.",
  acao_desconhecida: "O script não conhece essa ação. Atualize a implantação.",
  erro_interno: "O script teve um erro interno. Tente de novo.",
};

const textoDoErro = (codigo) => {
  if (MENSAGENS_ERRO[codigo]) {
    return MENSAGENS_ERRO[codigo];
  }

  return "Erro desconhecido.";
};

const mostrarAviso = (elemento, texto, tipo) => {
  elemento.textContent = texto;
  elemento.classList.remove("aviso-ok", "aviso-erro");

  if (tipo === "ok") {
    elemento.classList.add("aviso-ok");
  } else if (tipo === "erro") {
    elemento.classList.add("aviso-erro");
  }
};

const configuracaoPreenchida = () => {
  const idOk = CONFIG.clientId.indexOf("COLE_AQUI") === -1;
  const urlOk = CONFIG.urlScript.indexOf("COLE_AQUI") === -1;

  return idOk && urlOk;
};

// Content-Type text/plain evita o bloqueio de CORS (sem pré-checagem)
const chamarScript = async (acao, dados) => {
  const resposta = await fetch(CONFIG.urlScript, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ acao: acao, token: token, dados: dados || {} }),
  });

  return resposta.json();
};

const mostrarPainel = (usuario) => {
  nomeUsuario.textContent = usuario.nome || "usuário";
  emailUsuario.textContent = usuario.email || "";
  mostrarAviso(resultadoPing, "", "");
  telaLogin.hidden = true;
  telaPainel.hidden = false;
};

const mostrarLogin = () => {
  token = "";
  telaPainel.hidden = true;
  telaLogin.hidden = false;
};

// Depois do login, o script confirma se o e-mail está na lista permitida
const verificarAcesso = async () => {
  mostrarAviso(avisoLogin, "Verificando acesso...", "");

  try {
    const resposta = await chamarScript("ping");

    if (resposta && resposta.ok) {
      mostrarAviso(avisoLogin, "", "");
      mostrarPainel(resposta.resultado.usuario);
    } else {
      const codigo = resposta ? resposta.erro : "";

      mostrarLogin();
      mostrarAviso(avisoLogin, textoDoErro(codigo), "erro");
    }
  } catch (erro) {
    mostrarLogin();
    mostrarAviso(
      avisoLogin,
      "Não consegui falar com o script. Confira a URL do /exec.",
      "erro",
    );
  }
};

const aoEntrar = (resposta) => {
  token = resposta.credential;
  verificarAcesso();
};

const testarPing = async () => {
  botaoPing.disabled = true;
  mostrarAviso(resultadoPing, "Testando...", "");

  try {
    const resposta = await chamarScript("ping");

    if (resposta && resposta.ok) {
      mostrarAviso(
        resultadoPing,
        "Conexão funcionando. Acesso liberado.",
        "ok",
      );
    } else {
      const codigo = resposta ? resposta.erro : "";

      mostrarAviso(resultadoPing, textoDoErro(codigo), "erro");
    }
  } catch (erro) {
    mostrarAviso(
      resultadoPing,
      "Não consegui falar com o script. Confira a URL do /exec.",
      "erro",
    );
  }

  botaoPing.disabled = false;
};

const sair = () => {
  if (window.google && google.accounts && google.accounts.id) {
    google.accounts.id.disableAutoSelect();
  }

  mostrarLogin();
  mostrarAviso(avisoLogin, "Você saiu.", "");
};

const iniciarGoogle = () => {
  if (!configuracaoPreenchida()) {
    mostrarAviso(
      avisoLogin,
      "Falta preencher o ID do cliente e a URL do script em js/admin.js.",
      "erro",
    );
    return;
  }

  if (!(window.google && google.accounts && google.accounts.id)) {
    mostrarAviso(
      avisoLogin,
      "Não foi possível carregar o login do Google. Verifique a internet.",
      "erro",
    );
    return;
  }

  google.accounts.id.initialize({
    client_id: CONFIG.clientId,
    callback: aoEntrar,
  });

  google.accounts.id.renderButton(document.getElementById("botao-google"), {
    theme: "filled_blue",
    size: "large",
    text: "signin_with",
    shape: "rectangular",
    locale: "pt-BR",
  });
};

botaoPing.addEventListener("click", testarPing);
botaoSair.addEventListener("click", sair);
window.addEventListener("load", iniciarGoogle);
