/* =========================================================
   REAL TURISMO — Painel administrativo
   Google Apps Script — Viagens, status e despesas
   ========================================================= */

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

const STATUS_VALIDOS = ["Pendente", "Confirmada", "Concluída", "Cancelada"];

const ERROS_DE_VALIDACAO = [
  "campos_obrigatorios",
  "datas_invalidas",
  "status_invalido",
  "valores_invalidos",
  "dados_invalidos",
  "viagem_nao_encontrada",
  "despesa_invalida",
  "despesa_nao_encontrada",
];

const COLUNAS_TEXTO = {
  Viagens: [
    "id",
    "dataIda",
    "dataVolta",
    "horarioSaida",
    "telefone",
    "criadoEm",
    "atualizadoEm",
  ],
  Clientes: ["id", "telefone"],
  Despesas: ["id", "viagemId", "data"],
};

const CONFIG_INICIAL = [
  ["veiculo", "Van Renault Master prata 01"],
  ["veiculo", "Van Renault Master prata 02"],
  ["veiculo", "Van Renault Master branca (15 lugares)"],
  ["veiculo", "Van Mercedes Sprinter prata (20 lugares)"],
  ["veiculo", "Van Mercedes Sprinter branca (20 lugares)"],
  ["veiculo", "Ônibus (50 lugares)"],
  ["pagamento", "Pix"],
  ["pagamento", "Dinheiro"],
  ["pagamento", "Cartão"],
  ["pagamento", "Transferência"],
];

function prepararPlanilha() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(ABAS).forEach((nome) => {
    let aba = planilha.getSheetByName(nome);
    if (!aba) {
      aba = planilha.insertSheet(nome);
    }

    const colunas = ABAS[nome];
    aba
      .getRange(1, 1, 1, colunas.length)
      .setValues([colunas])
      .setFontWeight("bold")
      .setBackground("#0b2a66")
      .setFontColor("#ffffff");
    aba.setFrozenRows(1);

    const textos = COLUNAS_TEXTO[nome];
    if (textos) {
      textos.forEach((coluna) => {
        const posicao = colunas.indexOf(coluna) + 1;
        aba.getRange(2, posicao, aba.getMaxRows() - 1, 1).setNumberFormat("@");
      });
    }
  });

  const config = planilha.getSheetByName("Configuracoes");
  if (config.getLastRow() < 2) {
    config.getRange(2, 1, CONFIG_INICIAL.length, 2).setValues(CONFIG_INICIAL);
  }

  const padrao = planilha.getSheetByName("Página1");
  if (padrao && planilha.getSheets().length > 1) {
    planilha.deleteSheet(padrao);
  }
}

// Rodar UMA vez no editor do Apps Script (botão Executar). Pode rodar de novo sem problema.
// Renomeia a van Master prata antiga para "01", cria a "02" na aba Configuracoes
// e troca o nome nas viagens já salvas, para a regra de conflito continuar valendo.
function atualizarNomesDasVansMaster() {
  const antigo = "van renault master prata (15 lugares)";
  const nome01 = "Van Renault Master prata 01";
  const nome02 = "Van Renault Master prata 02";
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const resumo = { configuracoes: 0, viagens: 0, criouVan02: false };

  const config = planilha.getSheetByName("Configuracoes");
  if (config && config.getLastRow() >= 2) {
    const valores = config
      .getRange(2, 1, config.getLastRow() - 1, 2)
      .getValues();
    let linha01 = -1;
    let tem02 = false;

    valores.forEach((linha, indice) => {
      const ehVeiculo = String(linha[0]).trim().toLowerCase() === "veiculo";
      const texto = String(linha[1]).trim().toLowerCase();
      if (ehVeiculo && texto === antigo) {
        config.getRange(indice + 2, 2).setValue(nome01);
        resumo.configuracoes += 1;
        linha01 = indice + 2;
      }
      if (ehVeiculo && texto === nome01.toLowerCase()) {
        linha01 = indice + 2;
      }
      if (ehVeiculo && texto === nome02.toLowerCase()) {
        tem02 = true;
      }
    });

    if (!tem02) {
      if (linha01 < 0) {
        linha01 = config.getLastRow();
      }
      config.insertRowAfter(linha01);
      config.getRange(linha01 + 1, 1, 1, 2).setValues([["veiculo", nome02]]);
      resumo.criouVan02 = true;
    }
  }

  const viagens = planilha.getSheetByName("Viagens");
  if (viagens && viagens.getLastRow() >= 2) {
    const coluna = ABAS.Viagens.indexOf("veiculo") + 1;
    const intervalo = viagens.getRange(2, coluna, viagens.getLastRow() - 1, 1);
    const novos = intervalo.getValues().map((linha) => {
      if (String(linha[0]).trim().toLowerCase() === antigo) {
        resumo.viagens += 1;
        return [nome01];
      }
      return [linha[0]];
    });
    intervalo.setValues(novos);
  }

  console.log(JSON.stringify(resumo));
  return resumo;
}

const verificarLogin = (token) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  const resposta = UrlFetchApp.fetch(
    "https://oauth2.googleapis.com/tokeninfo?id_token=" +
      encodeURIComponent(token),
    { muteHttpExceptions: true },
  );
  if (resposta.getResponseCode() !== 200) {
    return null;
  }

  const dados = JSON.parse(resposta.getContentText());
  const propriedades = PropertiesService.getScriptProperties();
  const clientId = propriedades.getProperty("CLIENT_ID");
  const lista = propriedades.getProperty("EMAILS_PERMITIDOS");
  if (!clientId || !lista || dados.aud !== clientId) {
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

const obterAbaViagens = () => {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const aba = planilha.getSheetByName("Viagens");
  if (!aba) {
    throw new Error("aba_viagens_nao_encontrada");
  }
  return aba;
};

const listarViagens = () => {
  const aba = obterAbaViagens();
  const ultimaLinha = aba.getLastRow();
  if (ultimaLinha < 2) {
    return [];
  }

  const valores = aba
    .getRange(1, 1, ultimaLinha, ABAS.Viagens.length)
    .getValues();
  const cabecalhos = valores[0];
  return valores
    .slice(1)
    .map((linha) => {
      const viagem = {};
      cabecalhos.forEach((coluna, indice) => {
        let valor = linha[indice];
        if (valor instanceof Date) {
          let formato = "yyyy-MM-dd HH:mm:ss";
          if (coluna === "dataIda" || coluna === "dataVolta") {
            formato = "yyyy-MM-dd";
          }
          valor = Utilities.formatDate(
            valor,
            Session.getScriptTimeZone(),
            formato,
          );
        }
        viagem[coluna] = valor;
      });
      return viagem;
    })
    .reverse();
};

const normalizarTexto = (valor) =>
  String(valor || "")
    .trim()
    .toLowerCase();

const mesmoValor = (a, b) =>
  normalizarTexto(a) !== "" && normalizarTexto(a) === normalizarTexto(b);

const descreverMotivo = (novaViagem, existente) => {
  const motivos = [];
  if (mesmoValor(novaViagem.veiculo, existente.veiculo)) {
    motivos.push("veículo");
  }
  if (mesmoValor(novaViagem.motorista, existente.motorista)) {
    motivos.push("motorista");
  }
  return motivos.join(" e ");
};

const verificarConflitos = (novaViagem, viagens) => {
  if (normalizarTexto(novaViagem.status) === "cancelada") {
    return [];
  }

  const conflitos = viagens.filter((existente) => {
    if (normalizarTexto(existente.status) === "cancelada") {
      return false;
    }
    if (existente.id === novaViagem.id) {
      return false;
    }

    const fimExistente = existente.dataVolta || existente.dataIda;
    const datasCruzadas =
      novaViagem.dataIda <= fimExistente &&
      existente.dataIda <= novaViagem.dataVolta;

    if (datasCruzadas && descreverMotivo(novaViagem, existente) !== "") {
      return true;
    }
    return false;
  });

  return conflitos.map((viagem) => ({
    id: viagem.id,
    cliente: viagem.cliente,
    destino: viagem.destino,
    dataIda: viagem.dataIda,
    dataVolta: viagem.dataVolta,
    veiculo: viagem.veiculo,
    motorista: viagem.motorista,
    motivo: descreverMotivo(novaViagem, viagem),
  }));
};

const validarViagem = (dados) => {
  const obrigatorios = [
    "dataIda",
    "dataVolta",
    "destino",
    "cliente",
    "veiculo",
    "motorista",
  ];
  const faltando = obrigatorios.some(
    (campo) => !String(dados[campo] || "").trim(),
  );
  if (faltando) {
    throw new Error("campos_obrigatorios");
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dados.dataIda) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dados.dataVolta) ||
    dados.dataVolta < dados.dataIda
  ) {
    throw new Error("datas_invalidas");
  }

  const status = String(dados.status || "Pendente");
  if (!STATUS_VALIDOS.includes(status)) {
    throw new Error("status_invalido");
  }

  const valorTotal = Number(dados.valorTotal || 0);
  const sinalPago = Number(dados.sinalPago || 0);
  if (
    !Number.isFinite(valorTotal) ||
    !Number.isFinite(sinalPago) ||
    valorTotal < 0 ||
    sinalPago < 0 ||
    sinalPago > valorTotal
  ) {
    throw new Error("valores_invalidos");
  }
};

const acharLinhaDaViagem = (aba, id) => {
  const ultimaLinha = aba.getLastRow();
  if (ultimaLinha < 2) {
    return -1;
  }
  const ids = aba.getRange(2, 1, ultimaLinha - 1, 1).getValues();
  const indice = ids.findIndex((item) => String(item[0]) === String(id));
  if (indice < 0) {
    return -1;
  }
  return indice + 2;
};

const gravarLinhaViagem = (aba, numeroLinha, linha) => {
  const colunas = ABAS.Viagens;
  COLUNAS_TEXTO.Viagens.forEach((coluna) => {
    aba.getRange(numeroLinha, colunas.indexOf(coluna) + 1).setNumberFormat("@");
  });
  aba.getRange(numeroLinha, 1, 1, colunas.length).setValues([linha]);
};

const salvarViagem = (dados) => {
  if (!dados || typeof dados !== "object") {
    throw new Error("dados_invalidos");
  }
  validarViagem(dados);

  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(30000);
  try {
    const aba = obterAbaViagens();
    const viagens = listarViagens();
    const conflitos = verificarConflitos(dados, viagens);

    if (conflitos.length > 0 && dados.confirmarConflito !== true) {
      return { salvo: false, conflitos: conflitos };
    }

    const agora = new Date();
    const viagem = {};
    ABAS.Viagens.forEach((coluna) => {
      viagem[coluna] = "";
      if (dados[coluna] !== undefined && dados[coluna] !== null) {
        viagem[coluna] = dados[coluna];
      }
    });

    let numeroLinha = -1;
    if (!viagem.id) {
      viagem.id = Utilities.getUuid();
      viagem.criadoEm = agora.toISOString();
      numeroLinha = Math.max(aba.getLastRow(), 1) + 1;
    } else {
      const existente = viagens.find((item) => item.id === viagem.id);
      if (!existente) {
        throw new Error("viagem_nao_encontrada");
      }
      viagem.criadoEm = existente.criadoEm;
      numeroLinha = acharLinhaDaViagem(aba, viagem.id);
      if (numeroLinha < 2) {
        throw new Error("viagem_nao_encontrada");
      }
    }

    viagem.status = viagem.status || "Pendente";
    const valorTotal = Number(viagem.valorTotal) || 0;
    const sinalPago = Number(viagem.sinalPago) || 0;
    viagem.valorRestante = Math.max(0, valorTotal - sinalPago);
    viagem.atualizadoEm = agora.toISOString();

    const linha = ABAS.Viagens.map((coluna) => viagem[coluna]);
    gravarLinhaViagem(aba, numeroLinha, linha);

    return { salvo: true, viagem: viagem, conflitos: conflitos };
  } finally {
    bloqueio.releaseLock();
  }
};

const mudarStatus = (dados) => {
  if (!dados || !dados.id) {
    throw new Error("viagem_nao_encontrada");
  }
  if (!STATUS_VALIDOS.includes(dados.status)) {
    throw new Error("status_invalido");
  }

  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(30000);
  try {
    const aba = obterAbaViagens();
    const viagens = listarViagens();
    const existente = viagens.find(
      (item) => String(item.id) === String(dados.id),
    );
    if (!existente) {
      throw new Error("viagem_nao_encontrada");
    }

    const atualizada = Object.assign({}, existente, { status: dados.status });

    // Só reativar uma viagem cancelada pode criar conflito de agenda.
    const reativando =
      normalizarTexto(existente.status) === "cancelada" &&
      normalizarTexto(dados.status) !== "cancelada";
    if (reativando) {
      const conflitos = verificarConflitos(atualizada, viagens);
      if (conflitos.length > 0 && dados.confirmarConflito !== true) {
        return { salvo: false, conflitos: conflitos };
      }
    }

    const numeroLinha = acharLinhaDaViagem(aba, dados.id);
    if (numeroLinha < 2) {
      throw new Error("viagem_nao_encontrada");
    }

    atualizada.atualizadoEm = new Date().toISOString();
    aba
      .getRange(numeroLinha, ABAS.Viagens.indexOf("status") + 1)
      .setValue(atualizada.status);
    aba
      .getRange(numeroLinha, ABAS.Viagens.indexOf("atualizadoEm") + 1)
      .setValue(atualizada.atualizadoEm);

    return { salvo: true, viagem: atualizada };
  } finally {
    bloqueio.releaseLock();
  }
};

const obterAbaDespesas = () => {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Despesas");
  if (!aba) {
    throw new Error("aba_despesas_nao_encontrada");
  }
  return aba;
};

const listarDespesas = () => {
  const aba = obterAbaDespesas();
  if (aba.getLastRow() < 2) {
    return [];
  }

  return aba
    .getRange(2, 1, aba.getLastRow() - 1, ABAS.Despesas.length)
    .getValues()
    .map((linha) => {
      const despesa = {};
      ABAS.Despesas.forEach((coluna, posicao) => {
        let valor = linha[posicao];
        if (valor instanceof Date) {
          valor = Utilities.formatDate(
            valor,
            Session.getScriptTimeZone(),
            "yyyy-MM-dd",
          );
        }
        despesa[coluna] = valor;
      });
      return despesa;
    })
    .filter((despesa) => despesa.id !== "");
};

const linhaDaDespesa = (aba, id) => {
  const posicao = listarIdsDespesas(aba).indexOf(String(id));
  if (posicao < 0) {
    throw new Error("despesa_nao_encontrada");
  }
  return posicao + 2;
};

const listarIdsDespesas = (aba) => {
  if (aba.getLastRow() < 2) {
    return [];
  }
  return aba
    .getRange(2, 1, aba.getLastRow() - 1, 1)
    .getValues()
    .map((linha) => String(linha[0]));
};

const salvarDespesa = (dados) => {
  const valor = Number(dados.valor);
  const dataValida = /^\d{4}-\d{2}-\d{2}$/.test(String(dados.data));
  if (!dataValida || !dados.tipo || !(valor > 0)) {
    throw new Error("despesa_invalida");
  }

  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(30000);
  try {
    const aba = obterAbaDespesas();
    let numeroLinha = Math.max(aba.getLastRow(), 1) + 1;
    if (dados.id) {
      numeroLinha = linhaDaDespesa(aba, dados.id);
    }

    const despesa = {
      id: dados.id || Utilities.getUuid(),
      viagemId: dados.viagemId || "",
      tipo: String(dados.tipo),
      descricao: String(dados.descricao || ""),
      valor: valor,
      data: dados.data,
    };
    COLUNAS_TEXTO.Despesas.forEach((coluna) => {
      aba
        .getRange(numeroLinha, ABAS.Despesas.indexOf(coluna) + 1)
        .setNumberFormat("@");
    });
    aba
      .getRange(numeroLinha, 1, 1, ABAS.Despesas.length)
      .setValues([ABAS.Despesas.map((coluna) => despesa[coluna])]);
    return { despesa: despesa };
  } finally {
    bloqueio.releaseLock();
  }
};

const excluirDespesa = (dados) => {
  const bloqueio = LockService.getScriptLock();
  bloqueio.waitLock(30000);
  try {
    const aba = obterAbaDespesas();
    aba.deleteRow(linhaDaDespesa(aba, dados.id));
    return { excluido: true };
  } finally {
    bloqueio.releaseLock();
  }
};

const listarConfiguracoes = () => {
  const resultado = { veiculos: [], pagamentos: [] };
  const aba =
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Configuracoes");
  if (!aba || aba.getLastRow() < 2) {
    return resultado;
  }

  const chaves = {
    veiculo: "veiculos",
    pagamento: "pagamentos",
  };
  aba
    .getRange(2, 1, aba.getLastRow() - 1, 2)
    .getValues()
    .forEach((linha) => {
      const tipo = normalizarTexto(linha[0]);
      const valor = String(linha[1] || "").trim();
      if (!valor || !Object.prototype.hasOwnProperty.call(chaves, tipo)) {
        return;
      }
      const lista = resultado[chaves[tipo]];
      if (!lista.includes(valor)) {
        lista.push(valor);
      }
    });
  return resultado;
};

const ACOES = {
  listarConfiguracoes: () => listarConfiguracoes(),
  listarDespesas: () => ({ despesas: listarDespesas() }),
  salvarDespesa: (usuario, dados) => salvarDespesa(dados),
  excluirDespesa: (usuario, dados) => excluirDespesa(dados),
  ping: (usuario) => ({ usuario: usuario }),
  listarViagens: () => ({ viagens: listarViagens() }),
  salvarViagem: (usuario, dados) => salvarViagem(dados),
  mudarStatus: (usuario, dados) => mudarStatus(dados),
};

const responderJson = (objeto) =>
  ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON,
  );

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

  const acaoExiste = Object.prototype.hasOwnProperty.call(ACOES, pedido.acao);
  if (!acaoExiste) {
    return responderJson({ ok: false, erro: "acao_desconhecida" });
  }

  try {
    const resultado = ACOES[pedido.acao](usuario, pedido.dados || {});
    return responderJson({ ok: true, resultado: resultado });
  } catch (erro) {
    if (ERROS_DE_VALIDACAO.includes(erro.message)) {
      return responderJson({ ok: false, erro: erro.message });
    }
    console.error(erro);
    return responderJson({ ok: false, erro: "erro_interno" });
  }
}
