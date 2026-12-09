// =========================================
// 1. CONFIGURAÇÃO E UTILITÁRIOS
// =========================================
const WHATSAPP_PETIS = "5551999999999";
const CHAVE_CARRINHO_PETIS = "petis_carrinho_v1";
const LIMITE_MAXIMO_ITEM = 20;
const REGEX_NOME_VALIDO = /^[A-Za-zÀ-ÖØ-öø-ÿ]{4,10}$/;

function sanitizarNomeEmTempoReal(valor) {
    return valor
        .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "")
        .slice(0, 10);
}

function normalizarTexto(texto) {
    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

const formatadorBRL = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

function formatarValor(valor) {
    const numero = Number(valor) || 0;
    return formatadorBRL.format(numero);
}

// =========================================
// 2. ABAS DE CATEGORIAS E FILTRO DE BUSCA
// =========================================
const botoesCategoria = document.querySelectorAll(".tab-btn");
const abasConteudo = document.querySelectorAll(".aba-conteudo");
const mainProdutos = document.getElementById("pagina-produtos");
const inputBuscaProduto = document.getElementById("input-busca-produto");
const btnLimparBusca = document.getElementById("btn-limpar-busca");

function limparAvisosBusca() {
    document.querySelectorAll(".aviso-sem-resultado").forEach(aviso => aviso.remove());
}

function filtrarProdutos() {
    if (!inputBuscaProduto) return;

    const termo = normalizarTexto(inputBuscaProduto.value);
    limparAvisosBusca();

    // Sem termo: restaura o comportamento padrão das abas
    if (!termo) {
        abasConteudo.forEach(aba => {
            const ehAtiva = aba.classList.contains("active");
            aba.style.display = ehAtiva ? "block" : "none";
            aba.querySelectorAll(".card").forEach(card => {
                card.style.display = "";
            });
        });
        return;
    }

    // Com termo: busca em todas as categorias simultaneamente
    let totalVisiveis = 0;

    abasConteudo.forEach(aba => {
        let visiveisNaAba = 0;
        const cards = aba.querySelectorAll(".card");

        cards.forEach(card => {
            const nome = normalizarTexto(card.dataset.nome || card.querySelector("h3")?.textContent);
            const descricao = normalizarTexto(card.dataset.descricao || card.querySelector("p")?.textContent);
            const corresponde = nome.includes(termo) || descricao.includes(termo);

            card.style.display = corresponde ? "" : "none";
            if (corresponde) {
                visiveisNaAba++;
                totalVisiveis++;
            }
        });

        aba.style.display = visiveisNaAba > 0 ? "block" : "none";
    });

    if (totalVisiveis === 0) {
        const container = document.querySelector(".produtos-container") || mainProdutos;
        if (container) {
            const aviso = document.createElement("p");
            aviso.className = "aviso-sem-resultado";
            aviso.textContent = `Nenhum produto encontrado para "${inputBuscaProduto.value.trim()}" em nenhuma categoria.`;
            container.appendChild(aviso);
        }
    }
}

function inicializarAbas() {
    botoesCategoria.forEach(botao => {
        botao.addEventListener("click", () => {
            botoesCategoria.forEach(btn => btn.classList.remove("active"));
            botao.classList.add("active");

            const novaImagem = botao.getAttribute("data-bg");
            if (novaImagem && mainProdutos) {
                mainProdutos.style.setProperty("--bg-atual", `url("${novaImagem}")`);
            }

            const alvo = botao.getAttribute("data-categoria");
            abasConteudo.forEach(aba => {
                aba.classList.remove("active");
                if (aba.id === alvo) {
                    aba.classList.add("active");
                }
            });

            if (inputBuscaProduto && inputBuscaProduto.value.trim()) {
                inputBuscaProduto.value = "";
            }
            filtrarProdutos();
        });
    });
}

// =========================================
// 3. MODAL DE DETALHES DO PRODUTO
// =========================================
const modal = document.getElementById("modal-produto");
const fecharModalBtn = document.getElementById("fechar-modal");
const modalImg = document.getElementById("modal-img");
const modalTitulo = document.getElementById("modal-titulo");
const modalPrecoUnit = document.getElementById("modal-preco-unitario");
const modalDescricao = document.getElementById("modal-descricao");
const grupoCor = document.getElementById("grupo-cor");
const selectCor = document.getElementById("select-cor");
const inputQtd = document.getElementById("input-qtd");
const modalTotal = document.getElementById("modal-total");
const btnAdicionarCarrinho = document.getElementById("btn-adicionar-carrinho");

let precoAtual = 0;
let nomeAtual = "";

function limitarQuantidade(valor) {
    const num = parseInt(valor, 10);
    if (isNaN(num) || num < 1) return 1;
    if (num > LIMITE_MAXIMO_ITEM) return LIMITE_MAXIMO_ITEM;
    return num;
}

function atualizarSubtotalModal() {
    const qtd = limitarQuantidade(inputQtd.value);
    inputQtd.value = qtd;
    modalTotal.textContent = formatarValor(precoAtual * qtd);
}

function abrirModalPorCard(card) {
    nomeAtual = card.dataset.nome || card.querySelector("h3")?.textContent.trim() || "Produto";
    precoAtual = parseFloat(card.dataset.preco) || 0;
    const imagem = card.dataset.imagem || card.querySelector("img")?.getAttribute("src") || "";
    const descricao = card.dataset.descricao || "";
    const coresRaw = card.dataset.cores || "";

    modalImg.src = imagem;
    modalImg.alt = nomeAtual;
    modalTitulo.textContent = nomeAtual;
    modalPrecoUnit.textContent = `Preço unitário: ${formatarValor(precoAtual)}`;
    modalDescricao.textContent = descricao;
    inputQtd.value = 1;

    const cores = coresRaw
        .split(",")
        .map(c => c.trim())
        .filter(Boolean);

    selectCor.innerHTML = "";
    if (cores.length > 0) {
        grupoCor.style.display = "block";
        cores.forEach(cor => {
            const option = document.createElement("option");
            option.value = cor;
            option.textContent = cor;
            selectCor.appendChild(option);
        });
    } else {
        grupoCor.style.display = "none";
    }

    atualizarSubtotalModal();
    modal.classList.add("aberto");
    modal.setAttribute("aria-hidden", "false");
}

function fecharModal() {
    modal.classList.remove("aberto");
    modal.setAttribute("aria-hidden", "true");
}

// =========================================
// 4. CARRINHO, LOCALSTORAGE E WHATSAPP
// =========================================
const carrinhoLista = document.getElementById("carrinho-lista");
const carrinhoQtdItens = document.getElementById("carrinho-qtd-itens");
const carrinhoTotalGeral = document.getElementById("carrinho-total-geral");
const btnWhatsCarrinho = document.getElementById("btn-whatsapp-carrinho");
const btnLimparCarrinho = document.getElementById("btn-limpar-carrinho");
const inputNomeCliente = document.getElementById("input-nome-cliente");
const erroNomeCliente = document.getElementById("erro-nome-cliente");
const inputObservacaoPedido = document.getElementById("input-observacao-pedido");

function salvarCarrinho() {
    try {
        localStorage.setItem(CHAVE_CARRINHO_PETIS, JSON.stringify(carrinho));
    } catch (erro) {
        console.error("Não foi possível salvar o carrinho no localStorage:", erro);
    }
}

function limparStorageCarrinho() {
    try {
        localStorage.removeItem(CHAVE_CARRINHO_PETIS);
    } catch (erro) {
        console.error("Não foi possível limpar o carrinho no localStorage:", erro);
    }
}

function carregarCarrinho() {
    try {
        const salvo = localStorage.getItem(CHAVE_CARRINHO_PETIS);
        if (!salvo) return [];

        const dados = JSON.parse(salvo);
        return Array.isArray(dados) ? dados : [];
    } catch (erro) {
        console.error("Erro ao recuperar o carrinho do localStorage:", erro);
        return [];
    }
}

let carrinho = carregarCarrinho();

function calcularTotalGeral() {
    return carrinho.reduce((acc, item) => acc + (item.preco * item.quantidade), 0);
}

function validarNomeCliente(exibirMensagem = false) {
    const nome = inputNomeCliente.value.trim();

    if (!nome) {
        if (exibirMensagem) {
            erroNomeCliente.textContent = "O nome é obrigatório (de 4 a 10 letras).";
            inputNomeCliente.classList.add("campo-invalido");
        }
        return { valido: false, nome: "" };
    }

    if (!REGEX_NOME_VALIDO.test(nome)) {
        if (exibirMensagem) {
            erroNomeCliente.textContent = "Use apenas letras, de 4 a 10 caracteres (sem números ou símbolos).";
            inputNomeCliente.classList.add("campo-invalido");
        }
        return { valido: false, nome: "" };
    }

    erroNomeCliente.textContent = "";
    inputNomeCliente.classList.remove("campo-invalido");
    return { valido: true, nome };
}

function atualizarEstadoBotaoWhatsApp() {
    const temItens = carrinho.length > 0;
    const { valido } = validarNomeCliente(false);

    if (temItens && valido) {
        btnWhatsCarrinho.classList.remove("desabilitado");
    } else {
        btnWhatsCarrinho.classList.add("desabilitado");
    }
}

function adicionarAoCarrinho() {
    const qtd = limitarQuantidade(inputQtd.value);
    const cor = grupoCor.style.display !== "none" ? selectCor.value : "Padrão";
    const chaveItem = `${nomeAtual}__${cor}`;

    const itemExistente = carrinho.find(item => item.chave === chaveItem);

    if (itemExistente) {
        if (itemExistente.quantidade >= LIMITE_MAXIMO_ITEM) {
            alert(`Você já atingiu o limite máximo de ${LIMITE_MAXIMO_ITEM} unidades para "${nomeAtual}" (${cor}).`);
            return;
        }

        const novaQtd = itemExistente.quantidade + qtd;
        if (novaQtd > LIMITE_MAXIMO_ITEM) {
            itemExistente.quantidade = LIMITE_MAXIMO_ITEM;
            alert(`O limite máximo por produto é de ${LIMITE_MAXIMO_ITEM} unidades. A quantidade no carrinho foi ajustada para ${LIMITE_MAXIMO_ITEM}.`);
        } else {
            itemExistente.quantidade = novaQtd;
        }
    } else {
        carrinho.push({
            chave: chaveItem,
            nome: nomeAtual,
            cor: cor,
            preco: precoAtual,
            quantidade: qtd
        });
    }

    salvarCarrinho();
    renderizarCarrinho();
    fecharModal();
}

function alterarQuantidade(chave, delta) {
    const item = carrinho.find(i => i.chave === chave);
    if (!item) return;

    const novaQtd = item.quantidade + delta;

    if (novaQtd <= 0) {
        carrinho = carrinho.filter(i => i.chave !== chave);
    } else if (novaQtd > LIMITE_MAXIMO_ITEM) {
        alert(`O limite máximo é de ${LIMITE_MAXIMO_ITEM} unidades por produto.`);
        return;
    } else {
        item.quantidade = novaQtd;
    }

    salvarCarrinho();
    renderizarCarrinho();
}

function removerDoCarrinho(chave) {
    carrinho = carrinho.filter(item => item.chave !== chave);
    salvarCarrinho();
    renderizarCarrinho();
}

function gerarUrlWhatsAppCarrinho(totalGeral, nomeCliente) {
    const observacao = inputObservacaoPedido.value.trim();

    const linhasItens = carrinho.map((item, index) => {
        const subtotal = item.preco * item.quantidade;
        return `${index + 1}. *${item.nome}* (${item.cor}) — ${item.quantidade}x ${formatarValor(item.preco)} = *${formatarValor(subtotal)}*`;
    });

    let mensagem =
        `Olá! Gostaria de enviar meu pedido da *Petis*:\n` +
        `• *Cliente:* ${nomeCliente}\n\n` +
        `${linhasItens.join("\n")}\n\n` +
        `*Total geral:* ${formatarValor(totalGeral)}`;

    if (observacao) {
        mensagem += `\n• *Observação:* ${observacao}`;
    }

    return `https://wa.me/${WHATSAPP_PETIS}?text=${encodeURIComponent(mensagem)}`;
}

function renderizarCarrinho() {
    const totalUnidades = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
    const totalGeral = calcularTotalGeral();

    carrinhoQtdItens.textContent = totalUnidades;
    carrinhoTotalGeral.textContent = formatarValor(totalGeral);

    if (carrinho.length === 0) {
        carrinhoLista.innerHTML = `<li class="carrinho-vazio">Nenhum item adicionado ainda. Clique em um produto para escolher.</li>`;
        atualizarEstadoBotaoWhatsApp();
        return;
    }

    carrinhoLista.innerHTML = "";
    carrinho.forEach(item => {
        const li = document.createElement("li");
        li.className = "carrinho-item";

        const subtotal = item.preco * item.quantidade;
        const atingiuLimite = item.quantidade >= LIMITE_MAXIMO_ITEM;

        li.innerHTML = `
            <div class="carrinho-item-info">
                <strong>${item.nome}</strong> <span>(${item.cor})</span><br>
                <small>Unitário: ${formatarValor(item.preco)} • Subtotal: <strong>${formatarValor(subtotal)}</strong></small>
            </div>

            <div class="carrinho-controles">
                <button type="button" class="btn-qtd btn-menos" aria-label="Diminuir quantidade de ${item.nome}">&minus;</button>
                <span class="carrinho-qtd">${item.quantidade}</span>
                <button type="button" class="btn-qtd btn-mais" aria-label="Aumentar quantidade de ${item.nome}" ${atingiuLimite ? "disabled" : ""}>+</button>
                <button type="button" class="btn-remover" aria-label="Remover ${item.nome}">&times;</button>
            </div>
        `;

        li.querySelector(".btn-menos").addEventListener("click", () => alterarQuantidade(item.chave, -1));
        li.querySelector(".btn-mais").addEventListener("click", () => alterarQuantidade(item.chave, 1));
        li.querySelector(".btn-remover").addEventListener("click", () => removerDoCarrinho(item.chave));

        carrinhoLista.appendChild(li);
    });

    atualizarEstadoBotaoWhatsApp();
}

// =========================================
// 5. EVENTOS E INICIALIZAÇÃO
// =========================================
function registrarEventos() {
    document.querySelectorAll(".card").forEach(card => {
        card.style.cursor = "pointer";
        card.addEventListener("click", () => abrirModalPorCard(card));
    });

    if (inputBuscaProduto) {
        inputBuscaProduto.addEventListener("input", filtrarProdutos);
    }

    if (btnLimparBusca && inputBuscaProduto) {
        btnLimparBusca.addEventListener("click", () => {
            inputBuscaProduto.value = "";
            filtrarProdutos();
            inputBuscaProduto.focus();
        });
    }

    inputQtd.addEventListener("input", atualizarSubtotalModal);
    btnAdicionarCarrinho.addEventListener("click", adicionarAoCarrinho);

    fecharModalBtn.addEventListener("click", fecharModal);
    modal.addEventListener("click", (e) => {
        if (e.target === modal) fecharModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("aberto")) fecharModal();
    });

    btnLimparCarrinho.addEventListener("click", () => {
        carrinho = [];
        limparStorageCarrinho();
        renderizarCarrinho();
    });

    inputNomeCliente.addEventListener("input", () => {
        const limpo = sanitizarNomeEmTempoReal(inputNomeCliente.value);
        if (inputNomeCliente.value !== limpo) {
            inputNomeCliente.value = limpo;
        }
        validarNomeCliente(false);
        atualizarEstadoBotaoWhatsApp();
    });

    btnWhatsCarrinho.addEventListener("click", (e) => {
        e.preventDefault();

        if (carrinho.length === 0) {
            alert("Adicione pelo menos um produto ao carrinho antes de enviar.");
            return;
        }

        const { valido, nome } = validarNomeCliente(true);

        if (!valido) {
            alert("Verifique o campo 'Seu nome': ele é obrigatório e deve ter de 4 a 10 letras, sem números ou caracteres especiais.");
            inputNomeCliente.focus();
            return;
        }

        const url = gerarUrlWhatsAppCarrinho(calcularTotalGeral(), nome);
        window.open(url, "_blank", "noopener,noreferrer");

        carrinho = [];
        limparStorageCarrinho();
        inputObservacaoPedido.value = "";
        renderizarCarrinho();
    });
}

inicializarAbas();
registrarEventos();
renderizarCarrinho();
filtrarProdutos();