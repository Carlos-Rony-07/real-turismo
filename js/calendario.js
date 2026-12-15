/* =========================================================
   REAL TURISMO — calendario.js
   Calendário mensal das viagens (usa admin.js, despesas.js e acoes-viagem.js)
   ========================================================= */

const NOMES_DOS_MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

let mesCalendario = { ano: 0, mes: 0 };
let diaSelecionado = "";

const doisDigitos = (numero) => String(numero).padStart(2, "0");

const chaveDoDia = (ano, mes, dia) =>
  ano + "-" + doisDigitos(mes + 1) + "-" + doisDigitos(dia);

const fimDaViagem = (viagem) => String(viagem.dataVolta || viagem.dataIda);

// Viagens canceladas não contam, igual à regra de conflito do script.
const viagensDoDia = (chave) =>
  viagensCarregadas
    .filter(
      (viagem) =>
        viagem.status !== "Cancelada" &&
        String(viagem.dataIda) <= chave &&
        chave <= fimDaViagem(viagem),
    )
    .sort((a, b) => horaDaViagem(a).localeCompare(horaDaViagem(b)));

const igualNaoVazio = (a, b) => {
  const textoA = String(a || "")
    .trim()
    .toLowerCase();
  const textoB = String(b || "")
    .trim()
    .toLowerCase();
  return textoA !== "" && textoA === textoB;
};

const temConflitoNoDia = (viagens) =>
  viagens.some((primeira, indice) =>
    viagens
      .slice(indice + 1)
      .some(
        (segunda) =>
          igualNaoVazio(primeira.veiculo, segunda.veiculo) ||
          igualNaoVazio(primeira.motorista, segunda.motorista),
      ),
  );

const primeiraLetraMaiuscula = (texto) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const escolherDiaPadrao = () => {
  const hoje = hojeTexto();
  const mesDeHoje = hoje.slice(0, 7);
  const mesAtual = mesCalendario.ano + "-" + doisDigitos(mesCalendario.mes + 1);

  if (mesDeHoje === mesAtual) {
    diaSelecionado = hoje;
  } else {
    diaSelecionado = chaveDoDia(mesCalendario.ano, mesCalendario.mes, 1);
  }
};

const rotuloDoDia = (dia, viagens, ehHoje, temConflito) => {
  let rotulo = dia + " de " + NOMES_DOS_MESES[mesCalendario.mes] + ", ";

  if (viagens.length === 0) {
    rotulo += "sem viagens";
  } else if (viagens.length === 1) {
    rotulo += "1 viagem";
  } else {
    rotulo += viagens.length + " viagens";
  }
  if (temConflito) {
    rotulo += ", atenção: veículo ou motorista repetido";
  }
  if (ehHoje) {
    rotulo += ", hoje";
  }
  return rotulo;
};

const criarDia = (dia, hoje) => {
  const chave = chaveDoDia(mesCalendario.ano, mesCalendario.mes, dia);
  const viagens = viagensDoDia(chave);
  const temConflito = temConflitoNoDia(viagens);

  const botao = criarElemento("button", "dia-calendario", "");
  botao.type = "button";
  botao.dataset.dia = chave;
  botao.appendChild(criarElemento("span", "dia-numero", String(dia)));

  const pontos = criarElemento("span", "dia-pontos", "");
  pontos.setAttribute("aria-hidden", "true");
  viagens.slice(0, 3).forEach((viagem) => {
    const ponto = criarElemento("span", "ponto", "");
    ponto.dataset.status = viagem.status || "Pendente";
    pontos.appendChild(ponto);
  });
  if (viagens.length > 3) {
    pontos.appendChild(criarElemento("span", "mais-pontos", "+"));
  }
  botao.appendChild(pontos);

  if (viagens.length > 0) {
    botao.classList.add("dia-com-viagem");
  }
  if (temConflito) {
    botao.classList.add("dia-conflito");
    const alerta = criarElemento("span", "dia-alerta", "⚠");
    alerta.setAttribute("aria-hidden", "true");
    botao.appendChild(alerta);
  }

  const ehHoje = chave === hoje;
  if (ehHoje) {
    botao.classList.add("dia-hoje");
  }

  const selecionado = chave === diaSelecionado;
  if (selecionado) {
    botao.classList.add("dia-selecionado");
  }
  botao.setAttribute("aria-pressed", String(selecionado));
  botao.setAttribute(
    "aria-label",
    rotuloDoDia(dia, viagens, ehHoje, temConflito),
  );

  botao.addEventListener("click", () => {
    diaSelecionado = chave;
    desenharCalendario();
    const novo = campo("grade-calendario").querySelector(
      '[data-dia="' + chave + '"]',
    );
    if (novo) {
      novo.focus({ preventScroll: true });
    }
  });

  return botao;
};

const desenharGrade = () => {
  const { ano, mes } = mesCalendario;
  const hoje = hojeTexto();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const diaDaSemanaDoPrimeiro = new Date(ano, mes, 1).getDay();

  campo("titulo-mes").textContent = primeiraLetraMaiuscula(
    NOMES_DOS_MESES[mes] + " de " + ano,
  );

  const celulas = [];
  for (let vazio = 0; vazio < diaDaSemanaDoPrimeiro; vazio += 1) {
    const espaco = criarElemento("span", "dia-vazio", "");
    espaco.setAttribute("aria-hidden", "true");
    celulas.push(espaco);
  }
  for (let dia = 1; dia <= diasNoMes; dia += 1) {
    celulas.push(criarDia(dia, hoje));
  }

  campo("grade-calendario").replaceChildren(...celulas);
};

const descreverQuando = (viagem, chave) => {
  const fim = fimDaViagem(viagem);
  const hora = horaDaViagem(viagem);
  let textoHora = "";
  if (hora) {
    textoHora = " às " + hora;
  }

  if (viagem.dataIda === chave && fim === chave) {
    return "Ida e volta neste dia" + textoHora;
  }
  if (viagem.dataIda === chave) {
    return "Saída neste dia" + textoHora;
  }
  if (fim === chave) {
    return "Volta neste dia";
  }
  return (
    "Em viagem (de " +
    formatarData(viagem.dataIda) +
    " a " +
    formatarData(fim) +
    ")"
  );
};

const desenharDia = () => {
  const partes = diaSelecionado.split("-").map(Number);
  const data = new Date(partes[0], partes[1] - 1, partes[2]);
  campo("titulo-dia").textContent = primeiraLetraMaiuscula(
    data.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );

  const viagens = viagensDoDia(diaSelecionado);
  const lista = campo("lista-dia");
  lista.replaceChildren();

  campo("alerta-dia").hidden = !temConflitoNoDia(viagens);

  if (!viagens.length) {
    lista.appendChild(
      criarElemento("p", "lista-vazia", "Nenhuma viagem neste dia."),
    );
    return;
  }

  viagens.forEach((viagem) => {
    const cartao = criarElemento("article", "cartao-viagem", "");
    const topo = criarElemento("div", "viagem-topo", "");
    const status = criarElemento(
      "span",
      "status-viagem",
      viagem.status || "Pendente",
    );
    status.dataset.status = status.textContent;
    topo.append(
      criarElemento("h3", "", viagem.destino || "Viagem sem destino"),
      status,
    );
    cartao.appendChild(topo);

    adicionarDetalhe(cartao, "Quando", descreverQuando(viagem, diaSelecionado));
    adicionarDetalhe(cartao, "Cliente", viagem.cliente);
    adicionarDetalhe(cartao, "Veículo", viagem.veiculo);
    adicionarDetalhe(cartao, "Motorista", viagem.motorista);

    const abrir = criarElemento(
      "button",
      "botao botao-contorno botao-editar",
      "Abrir viagem para editar",
    );
    abrir.type = "button";
    abrir.addEventListener("click", () => {
      abrirAba("viagens");
      abrirFormulario(viagem);
    });
    cartao.appendChild(abrir);

    lista.appendChild(cartao);
  });
};

// Chamada ao abrir a aba e sempre que a lista de viagens é recarregada.
const desenharCalendario = () => {
  desenharGrade();
  desenharDia();
};

const mudarMes = (passo) => {
  const novo = new Date(mesCalendario.ano, mesCalendario.mes + passo, 1);
  mesCalendario = { ano: novo.getFullYear(), mes: novo.getMonth() };
  escolherDiaPadrao();
  desenharCalendario();
};

const irParaHoje = () => {
  const partes = hojeTexto().split("-").map(Number);
  mesCalendario = { ano: partes[0], mes: partes[1] - 1 };
  diaSelecionado = hojeTexto();
  desenharCalendario();
};

campo("botao-mes-anterior").addEventListener("click", () => mudarMes(-1));
campo("botao-mes-seguinte").addEventListener("click", () => mudarMes(1));
campo("botao-hoje").addEventListener("click", irParaHoje);
campo("botao-aba-calendario").addEventListener("click", () =>
  abrirAba("calendario"),
);

irParaHoje();
