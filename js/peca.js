const corpoTabela = document.getElementById('corpo-tabela-pecas');
const inputBuscaTabela = document.getElementById('buscar-peca-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormPeca = document.getElementById('modal-form-peca');
const tituloModalPeca = document.getElementById('titulo-modal-peca');
const formPeca = document.getElementById('form-peca');
const inputPecaId = document.getElementById('peca-id');
const btnSalvarPeca = document.getElementById('btn-peca');
const divMensagemModal = document.getElementById('mensagem-modal-peca');
const btnNovaPeca = document.getElementById('btn-nova-peca');
const btnFecharModalPeca = document.getElementById('btn-fechar-modal-peca');

let listaPecas = [];
let enviandoFormulario = false;

async function carregarPecas() {
    try {
        const resposta = await fetch('php/peca.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(corpoTabela, resultado.mensagem || 'Erro ao carregar peças.', 7);
            return;
        }

        listaPecas = resultado.dados;
        renderizarTabelaPecas(listaPecas);
    } catch (erro) {
        exibirMensagemTabela(corpoTabela, 'Erro de conexão com o servidor.', 7);
    }
}

function renderizarTabelaPecas(pecas) {
    corpoTabela.innerHTML = '';

    if (pecas.length === 0) {
        exibirMensagemTabela(corpoTabela, 'Nenhuma peça encontrada.', 7);
        return;
    }

    pecas.forEach((p) => {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = p.nome;

        const tdCodigo = document.createElement('td');
        tdCodigo.textContent = p.codigo;

        const tdFornecedor = document.createElement('td');
        tdFornecedor.textContent = p.fornecedor;

        const tdPrecoCusto = document.createElement('td');
        tdPrecoCusto.textContent = formatarMoeda(p.preco_custo);

        const tdPrecoVenda = document.createElement('td');
        tdPrecoVenda.textContent = formatarMoeda(p.preco_venda);

        const tdEstoque = document.createElement('td');
        tdEstoque.textContent = p.qtd_estoque;

        tr.appendChild(tdNome);
        tr.appendChild(tdCodigo);
        tr.appendChild(tdFornecedor);
        tr.appendChild(tdPrecoCusto);
        tr.appendChild(tdPrecoVenda);
        tr.appendChild(tdEstoque);
        tr.appendChild(criarCelulaAcoes(
            () => abrirModalEditarPeca(p.id),
            () => excluirPeca(p.id, p.nome)
        ));

        corpoTabela.appendChild(tr);
    });
}

inputBuscaTabela.addEventListener('input', () => {
    const termo = inputBuscaTabela.value.toLowerCase().trim();

    const filtrados = listaPecas.filter((p) =>
        p.nome.toLowerCase().includes(termo) ||
        p.codigo.toLowerCase().includes(termo) ||
        p.fornecedor.toLowerCase().includes(termo)
    );

    renderizarTabelaPecas(filtrados);
});

btnNovaPeca.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalFormPeca,
        form: formPeca,
        inputId: inputPecaId,
        tituloEl: tituloModalPeca,
        tituloTexto: 'Nova Peça',
        mensagemEl: divMensagemModal
    });
});

function abrirModalEditarPeca(id) {
    const peca = listaPecas.find((p) => Number(p.id) === Number(id));
    if (!peca) return;

    abrirModalFormulario({
        modal: modalFormPeca,
        form: formPeca,
        inputId: inputPecaId,
        tituloEl: tituloModalPeca,
        tituloTexto: 'Editar Peça',
        mensagemEl: divMensagemModal
    });

    inputPecaId.value = peca.id;
    document.getElementById('nome').value = peca.nome;
    document.getElementById('codigo').value = peca.codigo;
    document.getElementById('fornecedor').value = peca.fornecedor;
    document.getElementById('preco_custo').value = Number(peca.preco_custo).toFixed(2);
    document.getElementById('preco_venda').value = Number(peca.preco_venda).toFixed(2);
    document.getElementById('qtd_estoque').value = Number(peca.qtd_estoque);
}

configurarFechamentoModal(modalFormPeca, btnFecharModalPeca);

formPeca.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviandoFormulario) return;

    const id = inputPecaId.value.trim();
    const editando = id !== '';

    const payload = {
        nome: document.getElementById('nome').value.trim(),
        codigo: document.getElementById('codigo').value.trim(),
        fornecedor: document.getElementById('fornecedor').value.trim(),
        preco_custo: document.getElementById('preco_custo').value,
        preco_venda: document.getElementById('preco_venda').value,
        qtd_estoque: document.getElementById('qtd_estoque').value
    };

    if (editando) {
        payload.id = Number(id);
    }

    enviandoFormulario = true;
    btnSalvarPeca.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

    try {
        const resposta = await fetch('php/peca.php', {
            method: editando ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarPecas();
            setTimeout(() => {
                modalFormPeca.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        console.error('Erro no envio de peça:', erro);
        divMensagemModal.textContent = 'Erro de conexão com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarPeca.disabled = false;
    }
});

async function excluirPeca(id, nome) {
    excluirRegistro({
        url: 'php/peca.php',
        id: id,
        descricao: `a peça "${nome}"`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarPecas
    });
}

document.addEventListener('DOMContentLoaded', () => {
    carregarPecas();
});