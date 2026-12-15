/* =========================================================
   REAL TURISMO — acoes-viagem.js
   Botões do cartão da viagem: mudar status e WhatsApp do cliente
   (usa as funções de admin.js e despesas.js)
   ========================================================= */

const apenasDigitos = (texto) => String(texto || "").replace(/\D/g, "");

// Devolve o número no formato do wa.me (55 + DDD + número) ou "" se não servir.
const telefoneParaWhatsApp = (telefone) => {
  const digitos = apenasDigitos(telefone).replace(/^0+/, "");

  if (digitos.length === 10 || digitos.length === 11) {
    return "55" + digitos;
  }
  if (
    (digitos.length === 12 || digitos.length === 13) &&
    digitos.startsWith("55")
  ) {
    return digitos;
  }
  return "";
};

const primeiroNome = (nome) =>
  String(nome || "")
    .trim()
    .split(/\s+/)[0];

const horaDaViagem = (viagem) => {
  const achou = /(\d{1,2}):(\d{2})/.exec(String(viagem.horarioSaida || ""));
  if (!achou) {
    return "";
  }
  return achou[1].padStart(2, "0") + ":" + achou[2];
};

// Quantos dias faltam até a data (0 = hoje, 1 = amanhã, negativo = já passou).
const diasAte = (dataTexto) => {
  const alvo = String(dataTexto).split("-").map(Number);
  const hoje = hojeTexto().split("-").map(Number);
  const msAlvo = Date.UTC(alvo[0], alvo[1] - 1, alvo[2]);
  const msHoje = Date.UTC(hoje[0], hoje[1] - 1, hoje[2]);
  return Math.round((msAlvo - msHoje) / 86400000);
};

const linhasDaViagem = (viagem) => {
  const linhas = [];
  let ida = "Ida: " + formatarData(viagem.dataIda);
  const hora = horaDaViagem(viagem);
  if (hora) {
    ida += " às " + hora;
  }
  linhas.push(ida);
  if (viagem.embarque) {
    linhas.push("Embarque: " + viagem.embarque);
  }
  linhas.push("Volta: " + formatarData(viagem.dataVolta));
  if (viagem.veiculo) {
    linhas.push("Veículo: " + viagem.veiculo);
  }
  return linhas;
};

const linhasDoValor = (viagem) => {
  const total = Number(viagem.valorTotal) || 0;
  const sinal = Number(viagem.sinalPago) || 0;

  if (total <= 0) {
    return [];
  }

  const linhas = ["Valor total: " + formatarMoeda(total)];
  if (sinal > 0) {
    linhas.push("Sinal pago: " + formatarMoeda(sinal));
  }
  linhas.push("Restante: " + formatarMoeda(Math.max(0, total - sinal)));
  return linhas;
};

const textoDoLembrete = (viagem) => {
  const dias = diasAte(viagem.dataIda);
  const base = "Lembrete: a sua viagem para " + viagem.destino;

  if (dias === 0) {
    return base + " é hoje.";
  }
  if (dias === 1) {
    return base + " é amanhã.";
  }
  if (dias > 1) {
    return base + " é daqui a " + dias + " dias.";
  }
  return "Passando para lembrar da sua viagem para " + viagem.destino + ".";
};

// Pendente = confirmação. Confirmada = lembrete. Outros = mensagem simples.
const montarMensagem = (viagem) => {
  const nome = primeiroNome(viagem.cliente);
  let abertura = "Olá! Aqui é da Real Turismo.";
  if (nome) {
    abertura = "Olá, " + nome + "! Aqui é da Real Turismo.";
  }

  if (viagem.status === "Pendente") {
    const blocos = [
      abertura +
        "\nEstamos confirmando a sua viagem para " +
        viagem.destino +
        ".",
      linhasDaViagem(viagem).join("\n"),
    ];
    const valores = linhasDoValor(viagem);
    if (valores.length) {
      blocos.push(valores.join("\n"));
    }
    blocos.push("Está tudo certo? Responda esta mensagem para confirmarmos.");
    return blocos.join("\n\n");
  }

  if (viagem.status === "Confirmada") {
    const blocos = [
      abertura + "\n" + textoDoLembrete(viagem),
      linhasDaViagem(viagem).join("\n"),
    ];
    const valores = linhasDoValor(viagem);
    if (valores.length) {
      blocos.push(valores.join("\n"));
    }
    blocos.push("Qualquer dúvida, é só responder esta mensagem.");
    return blocos.join("\n\n");
  }

  return (
    abertura +
    "\nSobre a sua viagem para " +
    viagem.destino +
    " (" +
    formatarData(viagem.dataIda) +
    ").\n\nQualquer dúvida, é só responder esta mensagem."
  );
};

const textoDoBotaoWhatsApp = (status) => {
  if (status === "Pendente") {
    return "Enviar confirmação no WhatsApp";
  }
  if (status === "Confirmada") {
    return "Enviar lembrete no WhatsApp";
  }
  return "Abrir WhatsApp do cliente";
};

const linkDoWhatsApp = (viagem) => {
  const numero = telefoneParaWhatsApp(viagem.telefone);
  if (!numero) {
    return "";
  }
  return (
    "https://wa.me/" +
    numero +
    "?text=" +
    encodeURIComponent(montarMensagem(viagem))
  );
};

const PROXIMO_STATUS = {
  Pendente: { status: "Confirmada", texto: "Marcar como confirmada" },
  Confirmada: { status: "Concluída", texto: "Marcar como concluída" },
  Cancelada: { status: "Pendente", texto: "Reativar (volta para pendente)" },
};

const mudarStatusViagem = async (viagem, novoStatus, botao) => {
  botao.disabled = true;
  mostrarAviso(avisoLista, "Atualizando status...", "");

  try {
    const dados = { id: viagem.id, status: novoStatus };
    let resposta = await chamarScript("mudarStatus", dados);

    if (resposta && resposta.ok && !resposta.resultado.salvo) {
      const confirmar = await perguntarConflito(
        resposta.resultado.conflitos || [],
      );

      if (!confirmar) {
        mostrarAviso(
          avisoLista,
          "O status não foi alterado, por causa do conflito de agenda.",
          "erro",
        );
        return;
      }

      dados.confirmarConflito = true;
      resposta = await chamarScript("mudarStatus", dados);
    }

    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoLista);
      return;
    }

    const atualizou = await carregarViagens();
    if (atualizou) {
      mostrarAviso(
        avisoLista,
        "Status alterado para " + novoStatus + ".",
        "ok",
      );
    }
  } catch (erro) {
    mostrarAviso(
      avisoLista,
      "Não consegui alterar o status. Verifique a conexão e tente novamente.",
      "erro",
    );
  } finally {
    botao.disabled = false;
  }
};

const cancelarViagem = (viagem, botao) => {
  const texto =
    "Cancelar a viagem de " +
    (viagem.cliente || "cliente") +
    " para " +
    (viagem.destino || "destino") +
    "?";
  if (window.confirm(texto)) {
    mudarStatusViagem(viagem, "Cancelada", botao);
  }
};

// Chamada por admin.js para cada cartão da lista.
const adicionarAcoesViagem = (cartao, viagem) => {
  const acoes = criarElemento("div", "acoes-cartao", "");

  const link = linkDoWhatsApp(viagem);
  if (link) {
    const whatsapp = criarElemento(
      "a",
      "botao botao-whatsapp",
      textoDoBotaoWhatsApp(viagem.status),
    );
    whatsapp.href = link;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";
    acoes.appendChild(whatsapp);
  } else {
    acoes.appendChild(
      criarElemento(
        "p",
        "aviso-telefone",
        "Sem telefone válido para WhatsApp. Use “Editar viagem” para corrigir.",
      ),
    );
  }

  const proximo = PROXIMO_STATUS[viagem.status];
  if (proximo) {
    const botaoStatus = criarElemento(
      "button",
      "botao botao-contorno",
      proximo.texto,
    );
    botaoStatus.type = "button";
    botaoStatus.addEventListener("click", () => {
      mudarStatusViagem(viagem, proximo.status, botaoStatus);
    });
    acoes.appendChild(botaoStatus);
  }

  if (viagem.status === "Pendente" || viagem.status === "Confirmada") {
    const botaoCancelar = criarElemento(
      "button",
      "botao botao-perigo",
      "Cancelar viagem",
    );
    botaoCancelar.type = "button";
    botaoCancelar.addEventListener("click", () => {
      cancelarViagem(viagem, botaoCancelar);
    });
    acoes.appendChild(botaoCancelar);
  }

  cartao.appendChild(acoes);
};
