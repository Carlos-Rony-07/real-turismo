/* =========================================================
   REAL TURISMO — admin.js
   Cadastro, listagem, ordenação, filtros, aviso de conflito e sugestões da planilha
   (clientes: js/clientes.js)
   ========================================================= */

const CONFIG = {
  clientId:
    "683303333429-1k7upoe6tf828vjtvscj6o4gapcaeult.apps.googleusercontent.com",
  urlScript:
    "https://script.google.com/macros/s/AKfycbw6IZfaDumEr0kVjduB6VNR6R_fVPOEQfIPFkQ0_VNgulZkNPsRPikegdSbm2rLBNKH/exec",
};

let token = "";
let viagensCarregadas = [];

const telaLogin = document.getElementById("tela-login");
const telaPainel = document.getElementById("tela-painel");
const avisoLogin = document.getElementById("aviso-login");
const nomeUsuario = document.getElementById("nome-usuario");
const emailUsuario = document.getElementById("email-usuario");
const botaoSair = document.getElementById("botao-sair");
const botaoNovaViagem = document.getElementById("botao-nova-viagem");
const botaoAtualizar = document.getElementById("botao-atualizar");
const secaoFormulario = document.getElementById("secao-formulario");
const formulario = document.getElementById("form-viagem");
const botaoSalvar = document.getElementById("botao-salvar");
const avisoFormulario = document.getElementById("aviso-formulario");
const avisoLista = document.getElementById("aviso-lista");
const listaViagens = document.getElementById("lista-viagens");

const MENSAGENS_ERRO = {
  nao_autorizado:
    "Este e-mail não tem permissão, ou o login venceu. Entre de novo.",
  pedido_invalido: "O pedido enviado ao script estava inválido.",
  acao_desconhecida: "O script não conhece essa ação. Atualize a implantação.",
  erro_interno: "O script teve um erro interno. Tente de novo.",
  campos_obrigatorios: "Preencha todos os campos obrigatórios.",
  status_invalido: "Escolha um status válido.",
  valores_invalidos:
    "Confira os valores: não podem ser negativos, e o sinal não pode passar do valor total.",
  datas_invalidas: "Confira as datas: a volta não pode ser antes da ida.",
  dados_invalidos: "Os dados da viagem são inválidos.",
  viagem_nao_encontrada: "Não encontrei essa viagem para atualizar.",
};

const textoDoErro = (codigo) => {
  return MENSAGENS_ERRO[codigo] || "Erro desconhecido.";
};

const codigoDoErro = (resposta) => {
  if (resposta && resposta.erro) {
    return resposta.erro;
  }
  return "";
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

// Login vencido (o token do Google dura cerca de 1 hora): volta para a tela de entrada.
const tratarFalha = (resposta, elementoAviso) => {
  const codigo = codigoDoErro(resposta);

  if (codigo === "nao_autorizado" && !telaPainel.hidden) {
    mostrarLogin();
    mostrarAviso(avisoLogin, textoDoErro(codigo), "erro");
    return;
  }

  mostrarAviso(elementoAviso, textoDoErro(codigo), "erro");
};

const chamarScript = async (acao, dados) => {
  const resposta = await fetch(CONFIG.urlScript, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      acao: acao,
      token: token,
      dados: dados || {},
    }),
  });

  return resposta.json();
};

const formatarData = (data) => {
  if (!data) {
    return "—";
  }

  const partes = String(data).split("-");

  if (partes.length !== 3) {
    return data;
  }

  return partes[2] + "/" + partes[1] + "/" + partes[0];
};

const formatarMoeda = (valor) => {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "R$ 0,00";
  }

  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

const criarElemento = (tag, classe, texto) => {
  const elemento = document.createElement(tag);

  if (classe) {
    elemento.className = classe;
  }

  elemento.textContent = texto || "";

  return elemento;
};

const textoDoDetalhe = (valor) => {
  if (valor === undefined || valor === null || valor === "") {
    return "—";
  }
  return String(valor);
};

const adicionarDetalhe = (container, titulo, valor) => {
  const linha = criarElemento("p", "informacao-detalhada", "");

  const rotulo = criarElemento("strong", "", titulo + ": ");
  const conteudo = criarElemento("span", "", textoDoDetalhe(valor));

  linha.append(rotulo, conteudo);
  container.appendChild(linha);
};

const criarSecaoDetalhes = (titulo, dados) => {
  const secao = criarElemento("section", "grupo-detalhes", "");

  secao.appendChild(criarElemento("h4", "titulo-detalhes", titulo));

  dados.forEach((item) => {
    adicionarDetalhe(secao, item.titulo, item.valor);
  });

  return secao;
};

const renderizarViagens = (viagens) => {
  listaViagens.replaceChildren();

  if (!viagens.length) {
    listaViagens.appendChild(
      criarElemento("p", "lista-vazia", "Nenhuma viagem cadastrada ainda."),
    );

    return;
  }

  viagens.forEach((viagem, indice) => {
    const cartao = criarElemento("article", "cartao-viagem", "");

    const topo = criarElemento("div", "viagem-topo", "");

    const titulo = criarElemento(
      "h3",
      "",
      viagem.destino || "Viagem sem destino",
    );

    const status = criarElemento(
      "span",
      "status-viagem",
      viagem.status || "Pendente",
    );

    topo.append(titulo, status);
    status.dataset.status = status.textContent;
    cartao.dataset.status = status.textContent;
    cartao.dataset.busca = (
      viagem.destino +
      " " +
      viagem.cliente
    ).toLowerCase();
    cartao.appendChild(topo);

    // Informações resumidas sempre visíveis.

    const resumo = [
      "Ida: " +
        formatarData(viagem.dataIda) +
        " | Volta: " +
        formatarData(viagem.dataVolta),

      "Cliente: " + (viagem.cliente || "—"),

      "Veículo: " + (viagem.veiculo || "—"),

      "Motorista: " + (viagem.motorista || "—"),
    ];

    resumo.forEach((texto) => {
      cartao.appendChild(criarElemento("p", "detalhe-viagem", texto));
    });

    // Área com todas as informações.

    const detalhes = criarElemento("div", "detalhes-completos", "");

    detalhes.id = "detalhes-viagem-" + indice;
    detalhes.hidden = true;

    const valorTotal = Number(viagem.valorTotal) || 0;
    const sinalPago = Number(viagem.sinalPago) || 0;
    const restante = valorTotal - sinalPago;

    const secaoDatas = criarSecaoDetalhes("📅 Datas e horários", [
      {
        titulo: "Data de ida",
        valor: formatarData(viagem.dataIda),
      },
      {
        titulo: "Data de volta",
        valor: formatarData(viagem.dataVolta),
      },
      {
        titulo: "Horário de saída",
        valor: viagem.horarioSaida,
      },
    ]);

    const secaoCliente = criarSecaoDetalhes("👤 Cliente", [
      {
        titulo: "Nome",
        valor: viagem.cliente,
      },
      {
        titulo: "Telefone",
        valor: viagem.telefone,
      },
      {
        titulo: "Passageiros",
        valor: viagem.passageiros,
      },
    ]);

    const secaoTransporte = criarSecaoDetalhes("🚐 Transporte", [
      {
        titulo: "Destino",
        valor: viagem.destino,
      },
      {
        titulo: "Local de embarque",
        valor: viagem.embarque,
      },
      {
        titulo: "Veículo",
        valor: viagem.veiculo,
      },
      {
        titulo: "Motorista",
        valor: viagem.motorista,
      },
    ]);

    const secaoFinanceira = criarSecaoDetalhes("💰 Financeiro", [
      {
        titulo: "Valor total",
        valor: formatarMoeda(valorTotal),
      },
      {
        titulo: "Sinal pago",
        valor: formatarMoeda(sinalPago),
      },
      {
        titulo: "Valor restante",
        valor: formatarMoeda(restante),
      },
      {
        titulo: "Forma de pagamento",
        valor: viagem.formaPagamento,
      },
    ]);

    const secaoObservacoes = criarSecaoDetalhes("📝 Observações", [
      {
        titulo: "Informações",
        valor: viagem.observacoes,
      },
    ]);

    detalhes.append(
      secaoDatas,
      secaoCliente,
      secaoTransporte,
      secaoFinanceira,
      secaoObservacoes,
    );

    cartao.appendChild(detalhes);

    // Botão para mostrar ou esconder informações.

    const botaoDetalhes = criarElemento(
      "button",
      "botao botao-contorno botao-detalhes",
      "Ver todas as informações",
    );

    botaoDetalhes.type = "button";
    botaoDetalhes.setAttribute("aria-expanded", "false");
    botaoDetalhes.setAttribute("aria-controls", detalhes.id);

    botaoDetalhes.addEventListener("click", () => {
      const estaAberto = !detalhes.hidden;

      detalhes.hidden = estaAberto;

      if (estaAberto) {
        botaoDetalhes.textContent = "Ver todas as informações";
        botaoDetalhes.setAttribute("aria-expanded", "false");
      } else {
        botaoDetalhes.textContent = "Ocultar informações ▲";
        botaoDetalhes.setAttribute("aria-expanded", "true");
      }
    });

    cartao.appendChild(botaoDetalhes);

    // Botão independente para edição.

    const editar = criarElemento(
      "button",
      "botao botao-contorno botao-editar",
      "Editar viagem",
    );

    editar.type = "button";

    editar.addEventListener("click", () => {
      abrirFormulario(viagem);
    });

    cartao.appendChild(editar);

    // Status e WhatsApp (js/acoes-viagem.js).
    adicionarAcoesViagem(cartao, viagem);

    listaViagens.appendChild(cartao);
  });
};

const carregarViagens = async () => {
  botaoAtualizar.disabled = true;

  mostrarAviso(avisoLista, "Carregando viagens...", "");

  let carregou = false;

  try {
    const resposta = await chamarScript("listarViagens");

    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoLista);
    } else {
      viagensCarregadas = resposta.resultado.viagens || [];

      atualizarLista();
      mostrarIndicadores(viagensCarregadas);
      desenharCalendario();
      atualizarClientes();

      mostrarAviso(
        avisoLista,
        viagensCarregadas.length + " viagem(ns) encontrada(s).",
        "ok",
      );

      carregou = true;
    }
  } catch (erro) {
    mostrarAviso(
      avisoLista,
      "Não consegui carregar a lista. Confira a implantação do Apps Script.",
      "erro",
    );
  } finally {
    botaoAtualizar.disabled = false;
  }

  return carregou;
};

const limparFormulario = () => {
  formulario.reset();
  limparConflito();
  campo("valor-restante").textContent = formatarMoeda(0);

  document.getElementById("viagem-id").value = "";

  document.getElementById("titulo-formulario").textContent = "Cadastrar viagem";

  mostrarAviso(avisoFormulario, "", "");
};

const abrirFormulario = (viagem) => {
  limparFormulario();

  if (viagem) {
    document.getElementById("titulo-formulario").textContent = "Editar viagem";

    const campos = {
      "viagem-id": "id",
      "data-ida": "dataIda",
      "data-volta": "dataVolta",
      "horario-saida": "horarioSaida",
      destino: "destino",
      embarque: "embarque",
      cliente: "cliente",
      telefone: "telefone",
      passageiros: "passageiros",
      veiculo: "veiculo",
      motorista: "motorista",
      status: "status",
      "valor-total": "valorTotal",
      "sinal-pago": "sinalPago",
      "forma-pagamento": "formaPagamento",
      observacoes: "observacoes",
    };

    Object.keys(campos).forEach((id) => {
      const elemento = document.getElementById(id);

      const valorDoCampo = viagem[campos[id]];

      if (valorDoCampo === undefined || valorDoCampo === null) {
        elemento.value = "";
      } else {
        elemento.value = valorDoCampo;
      }
    });
  }

  atualizarRestante();
  secaoFormulario.hidden = false;

  secaoFormulario.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
};

const coletarDadosFormulario = () => ({
  id: document.getElementById("viagem-id").value,
  dataIda: document.getElementById("data-ida").value,
  dataVolta: document.getElementById("data-volta").value,
  horarioSaida: document.getElementById("horario-saida").value,
  destino: document.getElementById("destino").value.trim(),
  embarque: document.getElementById("embarque").value.trim(),
  cliente: document.getElementById("cliente").value.trim(),
  telefone: document.getElementById("telefone").value.trim(),
  passageiros: document.getElementById("passageiros").value,
  veiculo: document.getElementById("veiculo").value.trim(),
  motorista: document.getElementById("motorista").value.trim(),
  status: document.getElementById("status").value,
  valorTotal: document.getElementById("valor-total").value,
  sinalPago: document.getElementById("sinal-pago").value,
  formaPagamento: document.getElementById("forma-pagamento").value.trim(),
  observacoes: document.getElementById("observacoes").value.trim(),
});

const campo = (id) => document.getElementById(id);

const periodo = (viagem) =>
  formatarData(viagem.dataIda) + " a " + formatarData(viagem.dataVolta);

const limparConflito = () => {
  campo("alerta-conflito").hidden = true;
  formulario.querySelectorAll(".campo-conflito").forEach((item) => {
    item.classList.remove("campo-conflito");
  });
};

// Abre o aviso e devolve true se o usuário escolher salvar mesmo assim.
const perguntarConflito = (conflitos) => {
  const modal = campo("modal-conflito");
  const lista = campo("lista-conflitos");
  lista.replaceChildren();

  conflitos.forEach((item) => {
    const cartao = criarElemento("div", "conflito", "");
    if (item.motivo.includes("veículo")) {
      cartao.appendChild(
        criarElemento("p", "motivo", "Mesmo veículo: " + item.veiculo),
      );
    }
    if (item.motivo.includes("motorista")) {
      cartao.appendChild(
        criarElemento("p", "motivo", "Mesmo motorista: " + item.motorista),
      );
    }
    adicionarDetalhe(cartao, "Quando", periodo(item));
    adicionarDetalhe(cartao, "Cliente", item.cliente);
    adicionarDetalhe(cartao, "Destino", item.destino);
    lista.appendChild(cartao);
  });

  modal.returnValue = "";
  modal.showModal();

  return new Promise((resolver) => {
    modal.addEventListener(
      "close",
      () => resolver(modal.returnValue === "salvar"),
      { once: true },
    );
  });
};

// Depois de "Voltar e corrigir": mostra o motivo e marca os campos.
const marcarConflito = (conflitos) => {
  const ids = ["data-ida", "data-volta"];
  if (conflitos.some((item) => item.motivo.includes("veículo"))) {
    ids.push("veiculo");
  }
  if (conflitos.some((item) => item.motivo.includes("motorista"))) {
    ids.push("motorista");
  }
  ids.forEach((id) => {
    campo(id).parentElement.classList.add("campo-conflito");
  });

  const alerta = campo("alerta-conflito");
  alerta.textContent =
    "⚠ Viagem NÃO salva por conflito de agenda. Altere um dos campos em vermelho: datas, veículo ou motorista.";
  alerta.hidden = false;
  alerta.scrollIntoView({ behavior: "smooth", block: "center" });
};

const atualizarRestante = () => {
  const total = Number(campo("valor-total").value) || 0;
  const sinal = Number(campo("sinal-pago").value) || 0;
  campo("valor-restante").textContent = formatarMoeda(total - sinal);
};

const mostrarIndicadores = (viagens) => {
  const hoje = new Date().toLocaleDateString("sv-SE");
  const ativas = viagens.filter((v) => v.status !== "Cancelada");
  const aReceber = ativas.reduce(
    (soma, v) =>
      soma + (Number(v.valorTotal) || 0) - (Number(v.sinalPago) || 0),
    0,
  );
  const itens = [
    [
      "Próximas viagens",
      ativas.filter((v) => v.status !== "Concluída" && v.dataVolta >= hoje)
        .length,
    ],
    ["Pendentes", ativas.filter((v) => v.status === "Pendente").length],
    ["A receber", formatarMoeda(aReceber)],
    ["Canceladas", viagens.length - ativas.length],
  ];

  campo("indicadores").replaceChildren(
    ...itens.map(([titulo, valor]) => {
      const caixa = criarElemento("p", "indicador", titulo);
      caixa.appendChild(criarElemento("strong", "", String(valor)));
      return caixa;
    }),
  );
};

const filtrarViagens = () => {
  const busca = campo("busca").value.trim().toLowerCase();
  const status = campo("filtro-status").value;

  listaViagens.querySelectorAll(".cartao-viagem").forEach((cartao) => {
    const combinaBusca = cartao.dataset.busca.includes(busca);
    const combinaStatus = !status || cartao.dataset.status === status;
    cartao.hidden = !(combinaBusca && combinaStatus);
  });
};

const horaParaOrdenar = (viagem) => String(viagem.horarioSaida || "");

const compararPorIda = (a, b) => {
  const porData = String(a.dataIda).localeCompare(String(b.dataIda));
  if (porData !== 0) {
    return porData;
  }
  return horaParaOrdenar(a).localeCompare(horaParaOrdenar(b));
};

// "proximas": o que ainda vai acontecer, da data mais perto para a mais longe;
// depois o que já passou, da mais recente para a mais antiga.
const ordenarViagens = (viagens, modo) => {
  const copia = viagens.slice();

  if (modo === "antigas") {
    return copia.sort(compararPorIda);
  }
  if (modo === "recentes") {
    return copia.sort((a, b) => compararPorIda(b, a));
  }

  const hoje = new Date().toLocaleDateString("sv-SE");
  const aindaVaiAcontecer = (viagem) =>
    viagem.status !== "Concluída" &&
    viagem.status !== "Cancelada" &&
    String(viagem.dataVolta || viagem.dataIda) >= hoje;

  const proximas = copia.filter(aindaVaiAcontecer).sort(compararPorIda);
  const outras = copia
    .filter((viagem) => !aindaVaiAcontecer(viagem))
    .sort((a, b) => compararPorIda(b, a));

  return proximas.concat(outras);
};

const atualizarLista = () => {
  renderizarViagens(ordenarViagens(viagensCarregadas, campo("ordenar").value));
  filtrarViagens();
};

const enviarViagem = async (dados) => {
  botaoSalvar.disabled = true;
  limparConflito();

  mostrarAviso(avisoFormulario, "Salvando viagem...", "");

  try {
    const resposta = await chamarScript("salvarViagem", dados);

    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoFormulario);
      return;
    }

    const resultado = resposta.resultado;

    if (!resultado.salvo && resultado.conflitos && resultado.conflitos.length) {
      const confirmar = await perguntarConflito(resultado.conflitos);

      if (confirmar) {
        dados.confirmarConflito = true;
        await enviarViagem(dados);
        return;
      }

      mostrarAviso(avisoFormulario, "", "");
      marcarConflito(resultado.conflitos);
      return;
    }

    limparFormulario();

    secaoFormulario.hidden = true;

    const listaAtualizada = await carregarViagens();

    if (listaAtualizada) {
      mostrarAviso(avisoLista, "Viagem salva com sucesso.", "ok");
    }
  } catch (erro) {
    mostrarAviso(
      avisoFormulario,
      "Não consegui salvar. Verifique a conexão e tente novamente.",
      "erro",
    );
  } finally {
    botaoSalvar.disabled = false;
  }
};

// Preenche as sugestões dos campos com a aba Configuracoes da planilha.
// Se não vier nada, ficam as sugestões que já estão no HTML.
const preencherSugestoes = (idLista, valores) => {
  if (!valores || !valores.length) {
    return;
  }

  const opcoes = valores.map((valor) => {
    const opcao = document.createElement("option");
    opcao.value = valor;
    return opcao;
  });
  campo(idLista).replaceChildren(...opcoes);
};

const carregarConfiguracoes = async () => {
  try {
    const resposta = await chamarScript("listarConfiguracoes");

    if (resposta && resposta.ok) {
      const config = resposta.resultado;
      preencherSugestoes("lista-veiculos", config.veiculos);
      preencherSugestoes("lista-pagamentos", config.pagamentos);
    }
  } catch (erro) {
    // Sem internet ou sem a ação nova: continua com as sugestões do HTML.
  }
};

const mostrarPainel = (usuario) => {
  nomeUsuario.textContent = usuario.nome || "usuário";
  emailUsuario.textContent = usuario.email || "";

  telaLogin.hidden = true;
  telaPainel.hidden = false;

  carregarViagens();
  carregarConfiguracoes();
  carregarClientes();
};

const mostrarLogin = () => {
  token = "";

  telaPainel.hidden = true;
  telaLogin.hidden = false;
};

const verificarAcesso = async () => {
  mostrarAviso(avisoLogin, "Verificando acesso...", "");

  try {
    const resposta = await chamarScript("ping");

    if (resposta && resposta.ok) {
      mostrarAviso(avisoLogin, "", "");

      mostrarPainel(resposta.resultado.usuario);
    } else {
      mostrarLogin();

      mostrarAviso(avisoLogin, textoDoErro(codigoDoErro(resposta)), "erro");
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

const sair = () => {
  if (window.google && google.accounts && google.accounts.id) {
    google.accounts.id.disableAutoSelect();
  }

  mostrarLogin();

  mostrarAviso(avisoLogin, "Você saiu.", "");
};

const iniciarGoogle = () => {
  if (!CONFIG.clientId || !CONFIG.urlScript) {
    mostrarAviso(
      avisoLogin,
      "Falta preencher as configurações em js/admin.js.",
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

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const dados = coletarDadosFormulario();

  enviarViagem(dados);
});

botaoNovaViagem.addEventListener("click", () => {
  abrirFormulario(null);
});

document
  .getElementById("botao-cancelar-formulario")
  .addEventListener("click", () => {
    secaoFormulario.hidden = true;
    limparFormulario();
  });

botaoAtualizar.addEventListener("click", carregarViagens);

botaoSair.addEventListener("click", sair);

campo("busca").addEventListener("input", filtrarViagens);
campo("filtro-status").addEventListener("change", filtrarViagens);
campo("ordenar").addEventListener("change", atualizarLista);
campo("valor-total").addEventListener("input", atualizarRestante);
campo("sinal-pago").addEventListener("input", atualizarRestante);
formulario.addEventListener("input", (evento) => {
  evento.target.parentElement.classList.remove("campo-conflito");
});

window.addEventListener("load", iniciarGoogle);
