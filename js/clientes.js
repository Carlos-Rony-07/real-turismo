/* =========================================================
   REAL TURISMO — clientes.js
   Aba Clientes: histórico e total por cliente, sugestão no formulário da viagem
   (usa as funções de admin.js, despesas.js e acoes-viagem.js)
   O cliente é identificado pelo NOME (sem diferenciar maiúsculas, acentos e espaços repetidos).
   ========================================================= */

let clientesCarregados = [];

const formCliente = campo("form-cliente");
const botaoSalvarCliente = campo("botao-salvar-cliente");
const avisoFormCliente = campo("aviso-form-cliente");
const avisoClientes = campo("aviso-clientes");

MENSAGENS_ERRO.cliente_invalido = "Informe o nome do cliente.";

// Mesma regra do Code.gs: "José  Silva" e "jose silva" são o mesmo cliente.
const chaveDoNome = (nome) =>
  String(nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

// Junta a aba Clientes com os nomes que aparecem nas viagens.
// Quem tem viagem mas ainda não está na aba (antes da importação) também aparece.
const montarClientes = () => {
  const mapa = new Map();

  clientesCarregados.forEach((item) => {
    const chave = chaveDoNome(item.nome);
    if (!chave || mapa.has(chave)) {
      return;
    }
    mapa.set(chave, {
      chave: chave,
      nome: String(item.nome).trim(),
      telefone: String(item.telefone || "").trim(),
      observacoes: String(item.observacoes || "").trim(),
      naPlanilha: true,
      viagens: [],
    });
  });

  // Da mais antiga para a mais nova: o telefone mais recente vale.
  viagensCarregadas
    .slice()
    .sort(compararPorIda)
    .forEach((viagem) => {
      const chave = chaveDoNome(viagem.cliente);
      if (!chave) {
        return;
      }

      let cliente = mapa.get(chave);
      if (!cliente) {
        cliente = {
          chave: chave,
          nome: String(viagem.cliente).trim(),
          telefone: "",
          observacoes: "",
          naPlanilha: false,
          viagens: [],
        };
        mapa.set(chave, cliente);
      }

      cliente.viagens.push(viagem);
      if (viagem.telefone && (!cliente.telefone || !cliente.naPlanilha)) {
        cliente.telefone = String(viagem.telefone).trim();
      }
    });

  const lista = Array.from(mapa.values());
  lista.forEach((cliente) => {
    cliente.viagens.sort((a, b) => compararPorIda(b, a));
  });
  lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return lista;
};

// Viagens canceladas ficam fora do total.
const resumoDoCliente = (cliente) => {
  const validas = cliente.viagens.filter((v) => v.status !== "Cancelada");
  const total = validas.reduce(
    (soma, v) => soma + (Number(v.valorTotal) || 0),
    0,
  );
  const pago = validas.reduce(
    (soma, v) => soma + (Number(v.sinalPago) || 0),
    0,
  );

  return {
    quantidade: validas.length,
    canceladas: cliente.viagens.length - validas.length,
    total: total,
    pago: pago,
    aReceber: Math.max(0, total - pago),
  };
};

const textoDeViagens = (quantidade) => {
  if (quantidade === 1) {
    return "1 viagem";
  }
  return quantidade + " viagens";
};

// ---------- Sugestão no formulário da viagem ----------

const preencherListaDeClientes = (clientes) => {
  const opcoes = clientes.map((cliente) => {
    const opcao = document.createElement("option");
    opcao.value = cliente.nome;
    return opcao;
  });
  campo("lista-clientes").replaceChildren(...opcoes);
};

const avisarClienteDoFormulario = () => {
  const aviso = campo("aviso-cliente");
  const chave = chaveDoNome(campo("cliente").value);

  if (!chave) {
    mostrarAviso(aviso, "", "");
    return;
  }

  const cliente = montarClientes().find((item) => item.chave === chave);
  if (!cliente) {
    mostrarAviso(
      aviso,
      "Cliente novo: será cadastrado ao salvar a viagem.",
      "",
    );
    return;
  }

  if (!campo("telefone").value.trim() && cliente.telefone) {
    campo("telefone").value = cliente.telefone;
  }

  const resumo = resumoDoCliente(cliente);
  let texto = "Cliente já cadastrado";
  if (resumo.quantidade > 0) {
    texto += ": " + textoDeViagens(resumo.quantidade) + " no histórico.";
  } else {
    texto += ", ainda sem viagens.";
  }
  mostrarAviso(aviso, texto, "ok");
};

// ---------- Aba Clientes ----------

const abrirNovaViagemDoCliente = (cliente) => {
  abrirAba("viagens");
  abrirFormulario(null);
  campo("cliente").value = cliente.nome;
  campo("telefone").value = cliente.telefone;
  avisarClienteDoFormulario();
  campo("destino").focus();
};

const abrirFormularioCliente = (cliente) => {
  formCliente.reset();
  mostrarAviso(avisoFormCliente, "", "");

  if (cliente) {
    campo("titulo-cliente").textContent = "Editar cliente";
    campo("cliente-nome").value = cliente.nome;
    // O nome não muda aqui, porque as viagens guardam o nome como texto.
    campo("cliente-nome").readOnly = true;
    campo("cliente-telefone").value = cliente.telefone;
    campo("cliente-observacoes").value = cliente.observacoes;
  } else {
    campo("titulo-cliente").textContent = "Novo cliente";
    campo("cliente-nome").readOnly = false;
  }

  formCliente.hidden = false;
  formCliente.scrollIntoView({ behavior: "smooth", block: "start" });
  if (cliente) {
    campo("cliente-telefone").focus();
  } else {
    campo("cliente-nome").focus();
  }
};

const fecharFormularioCliente = () => {
  formCliente.hidden = true;
  formCliente.reset();
  mostrarAviso(avisoFormCliente, "", "");
};

const criarHistorico = (cliente) => {
  const lista = criarElemento("ul", "historico-cliente", "");

  cliente.viagens.forEach((viagem) => {
    const item = criarElemento("li", "historico-item", "");

    const topo = criarElemento("div", "viagem-topo", "");
    topo.appendChild(
      criarElemento("h4", "", viagem.destino || "Viagem sem destino"),
    );
    const status = criarElemento(
      "span",
      "status-viagem",
      viagem.status || "Pendente",
    );
    status.dataset.status = status.textContent;
    topo.appendChild(status);
    item.appendChild(topo);

    item.appendChild(
      criarElemento(
        "p",
        "",
        "Ida: " +
          formatarData(viagem.dataIda) +
          " | Volta: " +
          formatarData(viagem.dataVolta),
      ),
    );
    item.appendChild(
      criarElemento(
        "p",
        "",
        "Valor: " +
          formatarMoeda(viagem.valorTotal) +
          " | Pago: " +
          formatarMoeda(viagem.sinalPago),
      ),
    );

    const abrir = criarElemento(
      "button",
      "botao botao-contorno",
      "Abrir viagem para editar",
    );
    abrir.type = "button";
    abrir.addEventListener("click", () => {
      abrirAba("viagens");
      abrirFormulario(viagem);
    });
    item.appendChild(abrir);

    lista.appendChild(item);
  });

  return lista;
};

const criarCartaoCliente = (cliente, indice) => {
  const resumo = resumoDoCliente(cliente);
  const cartao = criarElemento("article", "cartao-viagem cartao-cliente", "");

  const topo = criarElemento("div", "viagem-topo", "");
  topo.appendChild(criarElemento("h3", "", cliente.nome));
  cartao.appendChild(topo);

  let telefone = "Sem telefone cadastrado";
  if (cliente.telefone) {
    telefone = "Telefone: " + cliente.telefone;
  }
  cartao.appendChild(criarElemento("p", "telefone-cliente", telefone));

  let linhaViagens = textoDeViagens(resumo.quantidade);
  if (resumo.canceladas > 0) {
    linhaViagens += " (mais " + resumo.canceladas + " cancelada(s))";
  }
  cartao.appendChild(criarElemento("p", "resumo-cliente", linhaViagens));
  cartao.appendChild(
    criarElemento(
      "p",
      "resumo-cliente",
      "Total das viagens: " +
        formatarMoeda(resumo.total) +
        " | A receber: " +
        formatarMoeda(resumo.aReceber),
    ),
  );
  if (cliente.observacoes) {
    cartao.appendChild(
      criarElemento(
        "p",
        "detalhe-viagem",
        "Observações: " + cliente.observacoes,
      ),
    );
  }

  const historico = criarHistorico(cliente);
  historico.id = "historico-cliente-" + indice;
  historico.hidden = true;

  const acoes = criarElemento("div", "acoes-cartao", "");

  const numero = telefoneParaWhatsApp(cliente.telefone);
  if (numero) {
    const whatsapp = criarElemento(
      "a",
      "botao botao-whatsapp",
      "Abrir WhatsApp do cliente",
    );
    whatsapp.href = "https://wa.me/" + numero;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";
    acoes.appendChild(whatsapp);
  }

  const novaViagem = criarElemento(
    "button",
    "botao botao-contorno",
    "Nova viagem para este cliente",
  );
  novaViagem.type = "button";
  novaViagem.addEventListener("click", () => abrirNovaViagemDoCliente(cliente));
  acoes.appendChild(novaViagem);

  const editar = criarElemento(
    "button",
    "botao botao-contorno",
    "Editar telefone e observações",
  );
  editar.type = "button";
  editar.addEventListener("click", () => abrirFormularioCliente(cliente));
  acoes.appendChild(editar);

  if (cliente.viagens.length > 0) {
    const botaoHistorico = criarElemento(
      "button",
      "botao botao-contorno botao-detalhes",
      "Ver histórico de viagens",
    );
    botaoHistorico.type = "button";
    botaoHistorico.setAttribute("aria-expanded", "false");
    botaoHistorico.setAttribute("aria-controls", historico.id);
    botaoHistorico.addEventListener("click", () => {
      const estavaAberto = !historico.hidden;
      historico.hidden = estavaAberto;
      botaoHistorico.setAttribute("aria-expanded", String(!estavaAberto));
      if (estavaAberto) {
        botaoHistorico.textContent = "Ver histórico de viagens";
      } else {
        botaoHistorico.textContent = "Ocultar histórico ▲";
      }
    });
    acoes.appendChild(botaoHistorico);
  }

  cartao.appendChild(acoes);
  cartao.appendChild(historico);
  return cartao;
};

const desenharClientes = () => {
  const lista = campo("lista-clientes-tela");
  const todos = montarClientes();
  const busca = chaveDoNome(campo("busca-cliente").value);
  const buscaNumeros = apenasDigitos(campo("busca-cliente").value);

  const visiveis = todos.filter((cliente) => {
    if (!busca) {
      return true;
    }
    if (cliente.chave.includes(busca)) {
      return true;
    }
    return (
      buscaNumeros !== "" &&
      apenasDigitos(cliente.telefone).includes(buscaNumeros)
    );
  });

  const comViagem = todos.filter((cliente) => cliente.viagens.length > 0);
  const itens = [
    ["Clientes", todos.length],
    ["Com viagens", comViagem.length],
  ];
  campo("resumo-clientes").replaceChildren(
    ...itens.map(([titulo, valor]) => {
      const caixa = criarElemento("p", "indicador", titulo);
      caixa.appendChild(criarElemento("strong", "", String(valor)));
      return caixa;
    }),
  );

  lista.replaceChildren();
  if (!todos.length) {
    lista.appendChild(
      criarElemento(
        "p",
        "lista-vazia",
        "Nenhum cliente ainda. Eles aparecem quando você salva uma viagem.",
      ),
    );
    return;
  }
  if (!visiveis.length) {
    lista.appendChild(
      criarElemento("p", "lista-vazia", "Nenhum cliente encontrado na busca."),
    );
    return;
  }

  visiveis.forEach((cliente, indice) => {
    lista.appendChild(criarCartaoCliente(cliente, indice));
  });
};

// Chamada por admin.js sempre que a lista de viagens é recarregada,
// e ao abrir a aba Clientes.
const atualizarClientes = () => {
  preencherListaDeClientes(montarClientes());
  desenharClientes();
};

const carregarClientes = async () => {
  try {
    const resposta = await chamarScript("listarClientes");
    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoClientes);
      return;
    }
    clientesCarregados = resposta.resultado.clientes || [];
    mostrarAviso(avisoClientes, "", "");
    atualizarClientes();
  } catch (erro) {
    mostrarAviso(
      avisoClientes,
      "Não consegui carregar os clientes. Mostrando os nomes que estão nas viagens.",
      "erro",
    );
  }
};

const salvarDadosDoCliente = async (evento) => {
  evento.preventDefault();

  const dados = {
    nome: campo("cliente-nome").value.trim(),
    telefone: campo("cliente-telefone").value.trim(),
    observacoes: campo("cliente-observacoes").value.trim(),
  };

  botaoSalvarCliente.disabled = true;
  mostrarAviso(avisoFormCliente, "Salvando cliente...", "");

  try {
    const resposta = await chamarScript("salvarCliente", dados);
    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoFormCliente);
      return;
    }
    fecharFormularioCliente();
    await carregarClientes();
    mostrarAviso(avisoClientes, "Cliente salvo.", "ok");
  } catch (erro) {
    mostrarAviso(
      avisoFormCliente,
      "Não consegui salvar. Verifique a conexão e tente novamente.",
      "erro",
    );
  } finally {
    botaoSalvarCliente.disabled = false;
  }
};

formCliente.addEventListener("submit", salvarDadosDoCliente);
campo("botao-cancelar-cliente").addEventListener(
  "click",
  fecharFormularioCliente,
);
campo("botao-novo-cliente").addEventListener("click", () =>
  abrirFormularioCliente(null),
);
campo("botao-aba-clientes").addEventListener("click", () =>
  abrirAba("clientes"),
);
campo("busca-cliente").addEventListener("input", desenharClientes);

// Formulário da viagem: ao escolher ou digitar um nome já cadastrado, sugere o telefone.
// Só no "change" e na escolha de uma sugestão da lista, para não preencher no meio da digitação.
campo("cliente").addEventListener("change", avisarClienteDoFormulario);
campo("cliente").addEventListener("input", (evento) => {
  if (!evento.inputType || evento.inputType === "insertReplacementText") {
    avisarClienteDoFormulario();
  }
});
formulario.addEventListener("reset", () => {
  mostrarAviso(campo("aviso-cliente"), "", "");
});
botaoSair.addEventListener("click", () => {
  clientesCarregados = [];
  fecharFormularioCliente();
});
