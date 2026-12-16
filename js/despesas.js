/* =========================================================
   REAL TURISMO — despesas.js
   Despesas e resumo do mês (usa as funções de admin.js)
   ========================================================= */

let despesasCarregadas = [];

const formDespesa = campo("form-despesa");
const botaoSalvarDespesa = campo("botao-salvar-despesa");
const avisoDespesa = campo("aviso-despesa");
const campoMes = campo("mes-resumo");

const CAMPOS_DESPESA = {
  "despesa-id": "id",
  "despesa-data": "data",
  "despesa-tipo": "tipo",
  "despesa-descricao": "descricao",
  "despesa-valor": "valor",
  "despesa-viagem": "viagemId",
};

MENSAGENS_ERRO.despesa_invalida =
  "Preencha a data, o tipo e um valor maior que zero.";
MENSAGENS_ERRO.despesa_nao_encontrada =
  "Não encontrei essa despesa. Atualize a lista.";

const hojeTexto = () => new Date().toLocaleDateString("sv-SE");

const nomeDaViagem = (id) => {
  const viagem = viagensCarregadas.find((item) => item.id === id);
  if (!viagem) {
    return "";
  }
  return viagem.destino + " (" + formatarData(viagem.dataIda) + ")";
};

const preencherViagens = () => {
  const lista = campo("despesa-viagem");
  const escolhida = lista.value;
  lista.replaceChildren(new Option("Nenhuma (despesa geral)", ""));
  viagensCarregadas.forEach((viagem) => {
    lista.add(new Option(nomeDaViagem(viagem.id), viagem.id));
  });
  lista.value = escolhida;
};

const limparDespesa = () => {
  formDespesa.reset();
  campo("despesa-id").value = "";
  campo("despesa-data").value = hojeTexto();
  campo("titulo-despesa").textContent = "Nova despesa";
  mostrarAviso(avisoDespesa, "", "");
};

const editarDespesa = (despesa) => {
  limparDespesa();
  Object.keys(CAMPOS_DESPESA).forEach((id) => {
    campo(id).value = despesa[CAMPOS_DESPESA[id]];
  });
  campo("titulo-despesa").textContent = "Editar despesa";
  formDespesa.scrollIntoView({ behavior: "smooth", block: "start" });
};

const mostrarResumo = () => {
  const mes = campoMes.value;
  const doMes = despesasCarregadas
    .filter((item) => String(item.data).startsWith(mes))
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));

  const gastos = doMes.reduce((soma, item) => soma + Number(item.valor), 0);
  const viagens = viagensCarregadas
    .filter((v) => v.status !== "Cancelada" && v.dataIda.startsWith(mes))
    .reduce((soma, v) => soma + (Number(v.valorTotal) || 0), 0);

  const itens = [
    ["Valor das viagens", viagens],
    ["Despesas", gastos],
    ["Diferença", viagens - gastos],
  ];
  campo("resumo-mes").replaceChildren(
    ...itens.map(([titulo, valor]) => {
      const caixa = criarElemento("p", "indicador", titulo);
      caixa.appendChild(criarElemento("strong", "", formatarMoeda(valor)));
      return caixa;
    }),
  );

  const lista = campo("lista-despesas");
  lista.replaceChildren();

  if (!doMes.length) {
    lista.appendChild(
      criarElemento("p", "lista-vazia", "Nenhuma despesa neste mês."),
    );
    return;
  }

  doMes.forEach((despesa) => {
    const cartao = criarElemento("article", "cartao-viagem", "");
    cartao.appendChild(
      criarElemento(
        "h3",
        "",
        despesa.tipo + " — " + formatarMoeda(despesa.valor),
      ),
    );
    adicionarDetalhe(cartao, "Data", formatarData(despesa.data));
    adicionarDetalhe(cartao, "Descrição", despesa.descricao);
    adicionarDetalhe(cartao, "Viagem", nomeDaViagem(despesa.viagemId));

    const editar = criarElemento("button", "botao botao-contorno", "Editar");
    editar.type = "button";
    editar.addEventListener("click", () => editarDespesa(despesa));

    const excluir = criarElemento("button", "botao botao-perigo", "Excluir");
    excluir.type = "button";
    excluir.addEventListener("click", () => excluirDespesa(despesa, excluir));

    cartao.append(editar, excluir);
    lista.appendChild(cartao);
  });
};

// Envia uma ação de despesa e recarrega a lista se der certo.
const enviarDespesa = async (acao, dados, botao, sucesso) => {
  botao.disabled = true;
  mostrarAviso(avisoDespesa, "Aguarde...", "");

  try {
    const resposta = await chamarScript(acao, dados);
    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, avisoDespesa);
      return;
    }
    limparDespesa();
    await carregarDespesas();
    mostrarAviso(avisoDespesa, sucesso, "ok");
  } catch (erro) {
    mostrarAviso(
      avisoDespesa,
      "Sem resposta do servidor. Atualize a lista antes de tentar de novo.",
      "erro",
    );
  } finally {
    botao.disabled = false;
  }
};

const excluirDespesa = (despesa, botao) => {
  const texto =
    "Excluir a despesa " +
    despesa.tipo +
    " de " +
    formatarMoeda(despesa.valor) +
    "?";
  if (window.confirm(texto)) {
    enviarDespesa(
      "excluirDespesa",
      { id: despesa.id },
      botao,
      "Despesa excluída.",
    );
  }
};

const carregarDespesas = async () => {
  const aviso = campo("aviso-despesas");
  mostrarAviso(aviso, "Carregando despesas...", "");

  try {
    const resposta = await chamarScript("listarDespesas");
    if (!resposta || !resposta.ok) {
      tratarFalha(resposta, aviso);
      return;
    }
    despesasCarregadas = resposta.resultado.despesas || [];
    preencherViagens();
    mostrarResumo();
    mostrarAviso(aviso, "", "");
  } catch (erro) {
    mostrarAviso(aviso, "Não consegui carregar as despesas.", "erro");
  }
};

const ABAS_DO_PAINEL = ["viagens", "despesas", "calendario", "clientes"];

const abrirAba = (nome) => {
  ABAS_DO_PAINEL.forEach((aba) => {
    campo("aba-" + aba).hidden = aba !== nome;
    campo("botao-aba-" + aba).setAttribute("aria-pressed", aba === nome);
  });

  if (nome === "despesas") {
    preencherViagens();
    carregarDespesas();
  }
  if (nome === "calendario") {
    desenharCalendario();
  }
  if (nome === "clientes") {
    atualizarClientes();
  }
};

formDespesa.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const dados = {};
  Object.keys(CAMPOS_DESPESA).forEach((id) => {
    dados[CAMPOS_DESPESA[id]] = campo(id).value.trim();
  });
  enviarDespesa("salvarDespesa", dados, botaoSalvarDespesa, "Despesa salva.");
});

campo("botao-limpar-despesa").addEventListener("click", limparDespesa);
campo("botao-aba-viagens").addEventListener("click", () => abrirAba("viagens"));
campo("botao-aba-despesas").addEventListener("click", () =>
  abrirAba("despesas"),
);
campoMes.addEventListener("change", mostrarResumo);
botaoSair.addEventListener("click", () => abrirAba("viagens"));

campoMes.value = hojeTexto().slice(0, 7);
limparDespesa();
