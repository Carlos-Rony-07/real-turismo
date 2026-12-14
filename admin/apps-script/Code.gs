/* =========================================================
   REAL TURISMO — Painel administrativo
   Google Apps Script (API do painel) — Etapa 1: login + planilha
   ---------------------------------------------------------
   NENHUM segredo fica neste arquivo. O que é configuração
   (Client ID e e-mails permitidos) fica em:
   Configurações do projeto > Propriedades do script
   ========================================================= */

/* ===== ESTRUTURA DA PLANILHA ===== */
const ABAS = {
  Viagens: [
    "id",
    "status",
    "dataIda",
    "dataVolta",
    "horarioSaida",
    "destino",
    "embarque",
    "cliente",
    "telefone",
    "passageiros",
    "veiculo",
    "motorista",
    "valorTotal",
    "sinalPago",
    "valorRestante",
    "formaPagamento",
    "observacoes",
    "criadoEm",
    "atualizadoEm",
  ],
  Clientes: ["id", "nome", "telefone", "observacoes", "criadoEm"],
  Despesas: ["id", "viagemId", "tipo", "descricao", "valor", "data"],
  Configuracoes: ["tipo", "valor"],
};

// Colunas que devem ficar como TEXTO (a planilha não pode transformar em data/número)
const COLUNAS_TEXTO = {
  Viagens: ["id", "dataIda", "dataVolta", "horarioSaida", "telefone"],
  Clientes: ["id", "telefone"],
  Despesas: ["id", "viagemId", "data"],
};

// Opções iniciais (o seu pai pode editar direto na aba Configuracoes)
const CONFIG_INICIAL = [
  ["veiculo", "Van Renault Master prata (15 lugares)"],
  ["veiculo", "Van Renault Master branca (15 lugares)"],
  ["veiculo", "Van Mercedes Sprinter prata (20 lugares)"],
  ["veiculo", "Van Mercedes Sprinter branca (20 lugares)"],
  ["veiculo", "Ônibus (50 lugares)"],
  ["pagamento", "Pix"],
  ["pagamento", "Dinheiro"],
  ["pagamento", "Cartão"],
  ["pagamento", "Transferência"],
];

/* ===== PREPARAR A PLANILHA (rode UMA vez, pelo editor) =====
   Obs.: as funções que o Google chama direto (prepararPlanilha, doGet e
   doPost) usam "function" e não arrow function, para o Apps Script
   reconhecê-las e listá-las no editor. */
function prepararPlanilha() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(ABAS).forEach((nome) => {
    let aba = planilha.getSheetByName(nome);

    if (!aba) {
      aba = planilha.insertSheet(nome);
    }

    const colunas = ABAS[nome];

    // Cabeçalho
    aba
      .getRange(1, 1, 1, colunas.length)
      .setValues([colunas])
      .setFontWeight("bold")
      .setBackground("#0b2a66")
      .setFontColor("#ffffff");
    aba.setFrozenRows(1);

    // Colunas de texto
    const textos = COLUNAS_TEXTO[nome];

    if (textos) {
      textos.forEach((coluna) => {
        const posicao = colunas.indexOf(coluna) + 1;
        aba.getRange(2, posicao, aba.getMaxRows() - 1, 1).setNumberFormat("@");
      });
    }
  });

  // Opções iniciais, só se a aba ainda estiver vazia
  const config = planilha.getSheetByName("Configuracoes");

  if (config.getLastRow() < 2) {
    config
      .getRange(2, 1, CONFIG_INICIAL.length, 2)
      .setValues(CONFIG_INICIAL);
  }

  // Remove a aba padrão vazia, se existir
  const padrao = planilha.getSheetByName("Página1");

  if (padrao && planilha.getSheets().length > 1) {
    planilha.deleteSheet(padrao);
  }
}

/* ===== LOGIN: CONFERE O TOKEN DO GOOGLE ===== */
// Devolve { email, nome } se o token for válido E o e-mail estiver na lista.
// Devolve null em qualquer outro caso.
const verificarLogin = (token) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  const resposta = UrlFetchApp.fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" +
      encodeURIComponent(token),
    { muteHttpExceptions: true },
  );

  // O Google recusa token falso ou vencido
  if (resposta.getResponseCode() !== 200) {
    return null;
  }

  const dados = JSON.parse(resposta.getContentText());
  const propriedades = PropertiesService.getScriptProperties();
  const clientId = propriedades.getProperty("CLIENT_ID");
  const lista = propriedades.getProperty("EMAILS_PERMITIDOS");

  if (!clientId || !lista) {
    return null;
  }

  // O token precisa ter sido emitido para o NOSSO site
  if (dados.aud !== clientId) {
    return null;
  }

  if (String(dados.email_verified) !== "true") {
    return null;
  }

  const permitidos = lista
    .split(",")
    .map((email) => email.trim().toLowerCase());

  if (!permitidos.includes(String(dados.email).toLowerCase())) {
    return null;
  }

  return { email: dados.email, nome: dados.name };
};

/* ===== AÇÕES DO PAINEL ===== */
// Cada etapa nova do painel acrescenta uma ação aqui.
const ACOES = {
  ping: (usuario) => {
    return { usuario: usuario };
  },
};

/* ===== ENTRADA DA API ===== */
const responderJson = (objeto) => {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON,
  );
};

// Abrir o endereço no navegador só mostra que o serviço está no ar (sem dados)
function doGet() {
  return responderJson({ ok: true, servico: "Real Turismo - painel" });
}

function doPost(evento) {
  let pedido = null;

  try {
    pedido = JSON.parse(evento.postData.contents);
  } catch (erro) {
    return responderJson({ ok: false, erro: "pedido_invalido" });
  }

  const usuario = verificarLogin(pedido.token);

  if (!usuario) {
    return responderJson({ ok: false, erro: "nao_autorizado" });
  }

  const acao = ACOES[pedido.acao];

  if (!acao) {
    return responderJson({ ok: false, erro: "acao_desconhecida" });
  }

  try {
    const resultado = acao(usuario, pedido.dados);
    return responderJson({ ok: true, resultado: resultado });
  } catch (erro) {
    return responderJson({ ok: false, erro: "erro_interno" });
  }
}
