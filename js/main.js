/* =========================================================
   REAL TURISMO — main.js
   ========================================================= */

/* ===== ELEMENTOS ===== */
const header = document.querySelector(".header");
const botaoMenu = document.querySelector(".menu-botao");
const menu = document.querySelector(".menu");
const linksMenu = document.querySelectorAll(".menu a");
const secoes = document.querySelectorAll("main section[id]");
const botaoWhatsApp = document.querySelector(".whatsapp-fixo");
const secaoContato = document.querySelector("#contato");
const formulario = document.querySelector("#form-orcamento");
const selectServico = document.querySelector("#servico");
const campoTelefone = document.querySelector("#telefone-form");
const campoPassageiros = document.querySelector("#passageiros");
const campoData = document.querySelector("#data");
const statusForm = document.querySelector("#form-status");
const numeroWhatsApp = "5586994834007";

/* ===== MENSAGENS DE WHATSAPP POR SERVIÇO ===== */
const mensagensWhatsApp = {
  geral: "Olá! Vim pelo site da Real Turismo e gostaria de pedir um orçamento.",
  turismo:
    "Olá! Vi o site da Real Turismo e gostaria de um orçamento para uma viagem de turismo.",
  romarias:
    "Olá! Vi o site da Real Turismo e gostaria de um orçamento para transporte de romaria.",
  eventos:
    "Olá! Vi o site da Real Turismo e gostaria de um orçamento para transporte para evento.",
  faq: "Olá! Tenho uma dúvida sobre as viagens da Real Turismo.",
};

const montarLinkWhatsApp = (texto) => {
  return (
    "https://wa.me/" + numeroWhatsApp + "?text=" + encodeURIComponent(texto)
  );
};

/* ===== HEADER: encolhe ao rolar ===== */
const atualizarHeader = () => {
  if (window.scrollY > 10) {
    header.classList.add("rolado");
  } else {
    header.classList.remove("rolado");
  }
};

window.addEventListener("scroll", atualizarHeader, { passive: true });
atualizarHeader();

/* ===== MENU DO CELULAR ===== */
const fecharMenu = () => {
  menu.classList.remove("aberto");

  botaoMenu.setAttribute("aria-expanded", "false");
  botaoMenu.setAttribute("aria-label", "Abrir menu");
};

const alternarMenu = () => {
  const aberto = menu.classList.toggle("aberto");

  if (aberto) {
    botaoMenu.setAttribute("aria-expanded", "true");
    botaoMenu.setAttribute("aria-label", "Fechar menu");
  } else {
    botaoMenu.setAttribute("aria-expanded", "false");
    botaoMenu.setAttribute("aria-label", "Abrir menu");
  }
};

botaoMenu.addEventListener("click", alternarMenu);

// Esc fecha o menu e devolve o foco ao botão
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && menu.classList.contains("aberto")) {
    fecharMenu();
    botaoMenu.focus();
  }
});

// Tocar fora do menu fecha
document.addEventListener("click", (evento) => {
  const clicouNoMenu = menu.contains(evento.target);
  const clicouNoBotao = botaoMenu.contains(evento.target);

  if (menu.classList.contains("aberto") && !clicouNoMenu && !clicouNoBotao) {
    fecharMenu();
  }
});

// Passar para a tela de desktop fecha
const telaDesktop = window.matchMedia("(min-width: 1024px)");

telaDesktop.addEventListener("change", (evento) => {
  if (evento.matches) {
    fecharMenu();
  }
});

/* ===== LINK DA SEÇÃO ATUAL ===== */
const marcarLink = (id) => {
  const destino = "#" + id;

  linksMenu.forEach((link) => {
    if (link.getAttribute("href") === destino) {
      link.classList.add("ativo");
    } else {
      link.classList.remove("ativo");
    }
  });
};

linksMenu.forEach((link) => {
  link.addEventListener("click", () => {
    fecharMenu();
    marcarLink(link.getAttribute("href").slice(1));
  });
});

const observadorSecoes = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        marcarLink(entrada.target.id);
      }
    });
  },
  {
    rootMargin: "-40% 0px -55% 0px",
  },
);

secoes.forEach((secao) => {
  observadorSecoes.observe(secao);
});

/* ===== ANIMAÇÃO AO ROLAR ===== */
const animados = document.querySelectorAll("[data-animar]");
const reduzirMovimento = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

if ("IntersectionObserver" in window && !reduzirMovimento) {
  const observadorAnimacao = new IntersectionObserver(
    (entradas, observador) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          observador.unobserve(entrada.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: "0px 0px -8% 0px",
    },
  );

  animados.forEach((elemento) => {
    observadorAnimacao.observe(elemento);
  });
} else {
  animados.forEach((elemento) => {
    elemento.classList.add("visivel");
  });
}

/* ===== BOTÃO FIXO DE WHATSAPP: some na seção de contato ===== */
const observadorContato = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        botaoWhatsApp.classList.add("oculto");
      } else {
        botaoWhatsApp.classList.remove("oculto");
      }
    });
  },
  {
    threshold: 0.2,
  },
);

observadorContato.observe(secaoContato);

/* ===== SERVIÇO PRÉ-SELECIONADO ===== */
document.querySelectorAll("[data-servico]").forEach((link) => {
  link.addEventListener("click", () => {
    selectServico.value = link.dataset.servico;
  });
});

/* ===== LINKS DE WHATSAPP COM MENSAGEM POR SERVIÇO ===== */
document.querySelectorAll("[data-whatsapp]").forEach((link) => {
  const mensagem = mensagensWhatsApp[link.dataset.whatsapp];

  if (mensagem !== undefined) {
    link.href = montarLinkWhatsApp(mensagem);
  }
});

/* ===== MÁSCARAS DO FORMULÁRIO ===== */
campoTelefone.addEventListener("input", () => {
  const digitos = campoTelefone.value.replace(/\D/g, "").slice(0, 11);
  let formatado = "";

  if (digitos.length > 0) {
    formatado = "(" + digitos.slice(0, 2);
  }

  if (digitos.length >= 3) {
    formatado += ") " + digitos.slice(2, 7);
  }

  if (digitos.length >= 8) {
    formatado += "-" + digitos.slice(7);
  }

  campoTelefone.value = formatado;
});

campoPassageiros.addEventListener("input", () => {
  campoPassageiros.value = campoPassageiros.value.replace(/\D/g, "");
});

// Calendário bloqueia datas passadas
const hoje = new Date().toLocaleDateString("en-CA");
campoData.setAttribute("min", hoje);

/* ===== FORMULÁRIO: ENVIA PELO WHATSAPP ===== */
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const nome = document.querySelector("#nome").value.trim();
  const telefone = campoTelefone.value.trim();
  const data = campoData.value;
  const passageiros = campoPassageiros.value;
  const mensagem = document.querySelector("#mensagem").value.trim();
  const servico = selectServico.options[selectServico.selectedIndex].text;
  let dataFormatada = "";

  if (data !== "") {
    dataFormatada = data.split("-").reverse().join("/");
  }

  let texto = "Olá! Gostaria de pedir um orçamento.";

  texto += "\n\nNome: " + nome;
  texto += "\nTelefone: " + telefone;
  texto += "\nServiço: " + servico;

  if (dataFormatada !== "") {
    texto += "\nData da viagem: " + dataFormatada;
  }

  if (passageiros !== "") {
    texto += "\nPassageiros: " + passageiros;
  }

  if (mensagem !== "") {
    texto += "\nDestino/observações: " + mensagem;
  }

  const textoCodificado = encodeURIComponent(texto);
  const url = "https://wa.me/" + numeroWhatsApp + "?text=" + textoCodificado;

  window.open(url, "_blank", "noopener");

  formulario.reset();

  statusForm.textContent =
    "Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.";

  setTimeout(() => {
    statusForm.textContent = "";
  }, 8000);
});

/* =========================================================
   MODAL DE DETALHES DO VEÍCULO
   ========================================================= */

/* ===== DADOS DOS VEÍCULOS =====
   COMO ATUALIZAR:
   - Fotos: troque o "src" de cada foto pelas fotos reais (pasta img/).
     Quando TODAS as fotos do veículo forem reais, mude fotosReais para true
     (isso esconde o aviso "Fotos ilustrativas").
   - Comodidades: preencha SÓ depois de confirmar com o responsável.
     Exemplo: comodidades: ["Ar-condicionado", "Espaço para bagagem"],
     Enquanto a lista estiver vazia, a seção "Comodidades" não aparece. */
const veiculos = {
  "van-15-prata": {
    nome: "Van Executiva Renault Master",
    tipo: "Van executiva",
    cor: "Prata",
    lugares: 15,
    descricao:
      "Van executiva Renault Master prata, com capacidade para 15 passageiros. Atende turismo, romarias e eventos.",
    comodidades: [],
    fotosReais: false,
    fotos: [
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master prata",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master prata",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master prata",
      },
    ],
  },

  "van-15-branca": {
    nome: "Van Executiva Renault Master",
    tipo: "Van executiva",
    cor: "Branca",
    lugares: 15,
    descricao:
      "Van executiva Renault Master branca, com capacidade para 15 passageiros. Atende turismo, romarias e eventos.",
    comodidades: [],
    fotosReais: false,
    fotos: [
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master branca",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master branca",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Renault Master branca",
      },
    ],
  },

  "van-20-prata": {
    nome: "Van Executiva Mercedes Sprinter",
    tipo: "Van executiva",
    cor: "Prata",
    lugares: 20,
    descricao:
      "Van executiva Mercedes-Benz Sprinter prata, com capacidade para 20 passageiros. Atende turismo, romarias e eventos.",
    comodidades: [],
    fotosReais: false,
    fotos: [
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter prata",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter prata",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter prata",
      },
    ],
  },

  "van-20-branca": {
    nome: "Van Executiva Mercedes Sprinter",
    tipo: "Van executiva",
    cor: "Branca",
    lugares: 20,
    descricao:
      "Van executiva Mercedes-Benz Sprinter branca, com capacidade para 20 passageiros. Atende turismo, romarias e eventos.",
    comodidades: [],
    fotosReais: false,
    fotos: [
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter branca",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter branca",
      },
      {
        src: "img/van15-prata.png",
        alt: "Van executiva Mercedes-Benz Sprinter branca",
      },
    ],
  },

  onibus: {
    nome: "Ônibus",
    tipo: "Ônibus",
    cor: "Prata",
    lugares: 50,
    descricao:
      "Ônibus prata com o logo da Real Turismo, com 50 lugares. Mais espaço e conforto para grandes grupos.",
    comodidades: [],
    fotosReais: false,
    fotos: [
      {
        src: "img/onibus.png",
        alt: "Ônibus prata com o logo e o nome Real Turismo",
      },
      {
        src: "img/onibus.png",
        alt: "Ônibus prata com o logo e o nome Real Turismo",
      },
      {
        src: "img/onibus.png",
        alt: "Ônibus prata com o logo e o nome Real Turismo",
      },
    ],
  },
};

/* ===== ELEMENTOS DO MODAL ===== */
const modal = document.querySelector("#modal-veiculo");
const modalFechar = document.querySelector("#modal-fechar");
const modalVoltar = document.querySelector("#modal-voltar");
const modalTitulo = document.querySelector("#modal-titulo");
const modalDados = document.querySelector("#modal-dados");
const modalDescricao = document.querySelector("#modal-descricao");
const modalBlocoComodidades = document.querySelector(
  "#modal-bloco-comodidades",
);
const modalComodidades = document.querySelector("#modal-comodidades");
const modalAviso = document.querySelector("#modal-aviso");
const modalWhatsApp = document.querySelector("#modal-whatsapp");
const galeriaPalco = document.querySelector("#galeria-palco");
const galeriaImagem = document.querySelector("#galeria-imagem");
const galeriaAnterior = document.querySelector("#galeria-anterior");
const galeriaProxima = document.querySelector("#galeria-proxima");
const galeriaContador = document.querySelector("#galeria-contador");
const galeriaMiniaturas = document.querySelector("#galeria-miniaturas");

/* ===== ESTADO DO MODAL ===== */
let veiculoAtual = null;
let fotoAtual = 0;
let botaoQueAbriu = null;

/* ===== GALERIA DE FOTOS ===== */
const mostrarFoto = (indice) => {
  const fotos = veiculoAtual.fotos;
  let novoIndice = indice;

  // Volta para o fim ou para o começo da lista
  if (novoIndice < 0) {
    novoIndice = fotos.length - 1;
  } else if (novoIndice >= fotos.length) {
    novoIndice = 0;
  }

  fotoAtual = novoIndice;

  galeriaImagem.src = fotos[fotoAtual].src;
  galeriaImagem.alt = fotos[fotoAtual].alt;
  galeriaContador.textContent =
    "Foto " + (fotoAtual + 1) + " de " + fotos.length;

  // Reinicia o efeito de aparecer
  galeriaImagem.classList.remove("trocou");
  void galeriaImagem.offsetWidth;
  galeriaImagem.classList.add("trocou");

  // Marca a miniatura da foto atual
  Array.from(galeriaMiniaturas.children).forEach((miniatura, posicao) => {
    if (posicao === fotoAtual) {
      miniatura.setAttribute("aria-current", "true");

      // Centraliza a miniatura na faixa (só quando há rolagem)
      galeriaMiniaturas.scrollLeft =
        miniatura.offsetLeft -
        (galeriaMiniaturas.clientWidth - miniatura.offsetWidth) / 2;
    } else {
      miniatura.removeAttribute("aria-current");
    }
  });
};

const fotoAnterior = () => {
  mostrarFoto(fotoAtual - 1);
};

const fotoSeguinte = () => {
  mostrarFoto(fotoAtual + 1);
};

const criarMiniaturas = () => {
  galeriaMiniaturas.innerHTML = "";

  const total = veiculoAtual.fotos.length;

  veiculoAtual.fotos.forEach((foto, indice) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "galeria-miniatura";
    botao.setAttribute(
      "aria-label",
      "Ver foto " + (indice + 1) + " de " + total,
    );

    const imagem = document.createElement("img");
    imagem.src = foto.src;
    imagem.alt = "";
    imagem.draggable = false;

    botao.appendChild(imagem);

    botao.addEventListener("click", () => {
      mostrarFoto(indice);
    });

    galeriaMiniaturas.appendChild(botao);
  });
};

/* ===== MENSAGEM DE WHATSAPP DO VEÍCULO ===== */
const montarMensagemVeiculo = (veiculo) => {
  const descricao =
    veiculo.nome +
    " " +
    veiculo.cor.toLowerCase() +
    " de " +
    veiculo.lugares +
    " lugares";

  const texto =
    "Olá! Vi no site o veículo: " +
    descricao +
    ". Gostaria de pedir um orçamento.";

  return montarLinkWhatsApp(texto);
};

/* ===== ABRIR E FECHAR ===== */
const abrirModal = (chave, botao) => {
  const veiculo = veiculos[chave];

  if (!veiculo) {
    return;
  }

  veiculoAtual = veiculo;
  botaoQueAbriu = botao;

  // Título, etiquetas e descrição
  modalTitulo.textContent = veiculo.nome;
  modalDescricao.textContent = veiculo.descricao;

  modalDados.innerHTML = "";

  [veiculo.tipo, veiculo.cor, veiculo.lugares + " lugares"].forEach((texto) => {
    const item = document.createElement("li");
    item.textContent = texto;
    modalDados.appendChild(item);
  });

  // Comodidades: a seção só aparece se a lista tiver itens
  modalComodidades.innerHTML = "";

  if (veiculo.comodidades.length > 0) {
    veiculo.comodidades.forEach((texto) => {
      const item = document.createElement("li");
      item.textContent = texto;
      modalComodidades.appendChild(item);
    });

    modalBlocoComodidades.hidden = false;
  } else {
    modalBlocoComodidades.hidden = true;
  }

  // Aviso enquanto as fotos forem provisórias
  if (veiculo.fotosReais === true) {
    modalAviso.hidden = true;
  } else {
    modalAviso.hidden = false;
  }

  // Com uma foto só, não precisa de setas nem miniaturas
  if (veiculo.fotos.length > 1) {
    galeriaAnterior.hidden = false;
    galeriaProxima.hidden = false;
    galeriaMiniaturas.hidden = false;
  } else {
    galeriaAnterior.hidden = true;
    galeriaProxima.hidden = true;
    galeriaMiniaturas.hidden = true;
  }

  // Botão de WhatsApp com o nome do veículo
  modalWhatsApp.href = montarMensagemVeiculo(veiculo);

  criarMiniaturas();

  document.body.classList.add("modal-aberto");
  modal.showModal();
  modal.querySelector(".modal-corpo").scrollTop = 0;

  mostrarFoto(0);
};

const fecharModal = () => {
  modal.close();
};

// Roda sempre que a janela fecha (botão, Esc ou clique fora)
modal.addEventListener("close", () => {
  document.body.classList.remove("modal-aberto");
  veiculoAtual = null;

  if (botaoQueAbriu) {
    botaoQueAbriu.focus();
  }
});

modalFechar.addEventListener("click", fecharModal);
modalVoltar.addEventListener("click", fecharModal);

// Clicar no fundo escuro fecha
modal.addEventListener("click", (evento) => {
  if (evento.target === modal) {
    fecharModal();
  }
});

// Setas do teclado trocam a foto
modal.addEventListener("keydown", (evento) => {
  if (evento.key === "ArrowLeft") {
    fotoAnterior();
  } else if (evento.key === "ArrowRight") {
    fotoSeguinte();
  }
});

galeriaAnterior.addEventListener("click", fotoAnterior);
galeriaProxima.addEventListener("click", fotoSeguinte);

/* ===== DESLIZAR NO CELULAR ===== */
let inicioToque = null;

galeriaPalco.addEventListener("pointerdown", (evento) => {
  inicioToque = evento.clientX;
});

galeriaPalco.addEventListener("pointerup", (evento) => {
  if (inicioToque === null) {
    return;
  }

  const diferenca = evento.clientX - inicioToque;
  inicioToque = null;

  if (diferenca > 50) {
    fotoAnterior();
  } else if (diferenca < -50) {
    fotoSeguinte();
  }
});

galeriaPalco.addEventListener("pointercancel", () => {
  inicioToque = null;
});

/* ===== BOTÕES "VER DETALHES" DA FROTA ===== */
document.querySelectorAll("[data-veiculo]").forEach((botao) => {
  botao.addEventListener("click", () => {
    abrirModal(botao.dataset.veiculo, botao);
  });
});
