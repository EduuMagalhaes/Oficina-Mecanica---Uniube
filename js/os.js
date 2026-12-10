const corpoTabela = document.getElementById('corpo-tabela-os');
const inputBuscaTabela = document.getElementById('buscar-os-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormOS = document.getElementById('modal-form-os');
const tituloModalOS = document.getElementById('titulo-modal-os');
const formOS = document.getElementById('form-os');
const inputOSId = document.getElementById('os-id');
const btnSalvarOS = document.getElementById('btn-salvar-os');
const divMensagemModal = document.getElementById('mensagem-modal-os');
const btnNovaOS = document.getElementById('btn-nova-os');
const btnFecharModalOS = document.getElementById('btn-fechar-modal-os');
const btnSelecionarCliente = document.getElementById('btn-selecionar-cliente');
const modalCliente = document.getElementById('modal-cliente');
const btnFecharModalCliente = document.getElementById('btn-fechar-modal-cliente');
const buscarCliente = document.getElementById('buscar-cliente');
const listaClientes = document.getElementById('lista-clientes');
const clienteId = document.getElementById('cliente_id');
const clienteNome = document.getElementById('cliente_nome');
const btnSelecionarVeiculo = document.getElementById('btn-selecionar-veiculo');
const modalVeiculo = document.getElementById('modal-veiculo');
const btnFecharModalVeiculo = document.getElementById('btn-fechar-modal-veiculo');
const buscarVeiculo = document.getElementById('buscar-veiculo');
const listaVeiculos = document.getElementById('lista-veiculos');
const veiculoId = document.getElementById('veiculo_id');
const veiculoNome = document.getElementById('veiculo_nome');
const selectMecanico = document.getElementById('mecanico_id');
const secaoPecasOS = document.getElementById('secao-pecas-os');
const formAdicionarPecaOS = document.getElementById('form-adicionar-peca-os');
const selectPecaOS = document.getElementById('peca_os_id');
const inputPecaOSQtd = document.getElementById('peca_os_qtd');
const btnAdicionarPecaOS = document.getElementById('btn-adicionar-peca-os');
const corpoTabelaPecasOS = document.getElementById('corpo-tabela-pecas-os');
const totalPecasOS = document.getElementById('total-pecas-os');

let listaOrdens = [];
let clientes = [];
let veiculos = [];
let pecasDisponiveis = [];
let enviandoFormulario = false;

async function carregarOrdensServico() {
    try {
        const resposta = await fetch('php/os.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(corpoTabela, resultado.mensagem || 'Erro ao carregar ordens de serviço.', 8);
            return;
        }

        listaOrdens = resultado.dados;
        renderizarTabelaOS(listaOrdens);
    } catch (erro) {
        exibirMensagemTabela(corpoTabela, 'Erro de conexão com o servidor.', 8);
    }
}

function renderizarTabelaOS(ordens) {
    corpoTabela.innerHTML = '';

    if (ordens.length === 0) {
        exibirMensagemTabela(corpoTabela, 'Nenhuma ordem de serviço encontrada.', 8);
        return;
    }

    ordens.forEach((os) => {
        const tr = document.createElement('tr');

        const tdId = document.createElement('td');
        tdId.textContent = `#${os.id}`;

        const tdCliente = document.createElement('td');
        tdCliente.textContent = os.cliente_nome;

        const tdVeiculo = document.createElement('td');
        tdVeiculo.textContent = `${os.placa} - ${os.marca} ${os.modelo}`;

        const tdMecanico = document.createElement('td');
        tdMecanico.textContent = os.mecanico_nome;

        const tdEntrada = document.createElement('td');
        tdEntrada.textContent = formatarData(os.data_entrada);

        const tdStatus = document.createElement('td');
        tdStatus.textContent = os.status;

        const tdTotalPecas = document.createElement('td');
        tdTotalPecas.textContent = formatarMoeda(os.total_pecas);

        tr.appendChild(tdId);
        tr.appendChild(tdCliente);
        tr.appendChild(tdVeiculo);
        tr.appendChild(tdMecanico);
        tr.appendChild(tdEntrada);
        tr.appendChild(tdStatus);
        tr.appendChild(tdTotalPecas);
        tr.appendChild(criarCelulaAcoes(
            () => abrirModalEditarOS(os.id),
            () => excluirOS(os.id)
        ));

        corpoTabela.appendChild(tr);
    });
}

inputBuscaTabela.addEventListener('input', () => {
    const termo = inputBuscaTabela.value.toLowerCase().trim();

    const filtrados = listaOrdens.filter((os) =>
        String(os.id).includes(termo) ||
        os.cliente_nome.toLowerCase().includes(termo) ||
        os.placa.toLowerCase().includes(termo) ||
        os.mecanico_nome.toLowerCase().includes(termo) ||
        os.status.toLowerCase().includes(termo)
    );

    renderizarTabelaOS(filtrados);
});

async function carregarClientes() {
    try {
        const resposta = await fetch('php/listar_clientes.php');
        const resultado = await resposta.json();
        if (resultado.sucesso) {
            clientes = resultado.clientes || resultado.dados || [];
            mostrarClientes('');
        }
    } catch (erro) {
        console.error('Erro ao carregar clientes:', erro);
    }
}

function mostrarClientes(texto) {
    listaClientes.innerHTML = '';
    const busca = texto.toLowerCase();
    const filtrados = clientes.filter((c) => c.nome.toLowerCase().includes(busca));

    if (filtrados.length === 0) {
        listaClientes.innerHTML = '<p class="cliente-item">Nenhum cliente encontrado.</p>';
        return;
    }

    filtrados.forEach((cliente) => {
        const item = document.createElement('div');
        item.className = 'cliente-item';
        item.textContent = cliente.nome;

        item.addEventListener('click', () => {
            clienteId.value = cliente.id;
            clienteNome.value = cliente.nome;
            veiculoId.value = '';
            veiculoNome.value = '';
            carregarVeiculos();
            fecharModalCliente();
        });

        listaClientes.appendChild(item);
    });
}

async function carregarVeiculos() {
    if (clienteId.value === '') {
        veiculos = [];
        mostrarVeiculos('');
        return;
    }

    try {
        const resposta = await fetch(`php/listar_veiculos_cliente.php?cliente_id=${clienteId.value}`);
        const resultado = await resposta.json();
        veiculos = resultado.sucesso ? (resultado.veiculos || resultado.dados || []) : [];
        mostrarVeiculos('');
    } catch (erro) {
        console.error('Erro ao carregar veículos:', erro);
        veiculos = [];
        mostrarVeiculos('');
    }
}

function mostrarVeiculos(texto) {
    listaVeiculos.innerHTML = '';
    const busca = texto.toLowerCase();
    const filtrados = veiculos.filter((v) => v.placa.toLowerCase().includes(busca));

    if (filtrados.length === 0) {
        listaVeiculos.innerHTML = '<p class="cliente-item">Nenhum veículo encontrado.</p>';
        return;
    }

    filtrados.forEach((veiculo) => {
        const item = document.createElement('div');
        item.className = 'cliente-item';
        item.textContent = `${veiculo.placa} - ${veiculo.marca} ${veiculo.modelo}`;

        item.addEventListener('click', () => {
            veiculoId.value = veiculo.id;
            veiculoNome.value = `${veiculo.placa} - ${veiculo.marca} ${veiculo.modelo}`;
            fecharModalVeiculo();
        });

        listaVeiculos.appendChild(item);
    });
}

async function carregarMecanicos() {
    try {
        const resposta = await fetch('php/listar_mecanicos.php');
        const resultado = await resposta.json();
        if (!resultado.sucesso) return;

        const lista = resultado.mecanicos || resultado.dados || [];
        selectMecanico.innerHTML = '<option value="">Selecione um mecânico</option>';
        lista.forEach((m) => {
            const opcao = document.createElement('option');
            opcao.value = m.id;
            opcao.textContent = m.nome;
            selectMecanico.appendChild(opcao);
        });
    } catch (erro) {
        console.error('Erro ao carregar mecânicos:', erro);
    }
}

async function carregarCatalogoPecas() {
    try {
        const resposta = await fetch('php/peca.php');
        const resultado = await resposta.json();
        if (!resultado.sucesso) return;

        pecasDisponiveis = resultado.dados || [];
        selectPecaOS.innerHTML = '<option value="">Selecione uma peça</option>';
        pecasDisponiveis.forEach((p) => {
            const opcao = document.createElement('option');
            opcao.value = p.id;
            opcao.textContent = `${p.codigo} - ${p.nome} (${formatarMoeda(p.preco_venda)} | Estoque: ${p.qtd_estoque})`;
            selectPecaOS.appendChild(opcao);
        });
    } catch (erro) {
        console.error('Erro ao carregar catálogo de peças:', erro);
    }
}

function abrirModalCliente() {
    modalCliente.style.display = 'flex';
    modalCliente.classList.add('aberto');
    buscarCliente.value = '';
    mostrarClientes('');
    buscarCliente.focus();
}

function fecharModalCliente() {
    modalCliente.classList.remove('aberto');
    modalCliente.style.display = 'none';
}

function abrirModalVeiculo() {
    if (clienteId.value === '') {
        divMensagemModal.textContent = 'Selecione um cliente antes de escolher o veículo.';
        divMensagemModal.className = 'erro';
        return;
    }

    carregarVeiculos();
    modalVeiculo.style.display = 'flex';
    modalVeiculo.classList.add('aberto');
    buscarVeiculo.value = '';
    mostrarVeiculos('');
    buscarVeiculo.focus();
}

function fecharModalVeiculo() {
    modalVeiculo.classList.remove('aberto');
    modalVeiculo.style.display = 'none';
}

btnSelecionarCliente.addEventListener('click', abrirModalCliente);
btnFecharModalCliente.addEventListener('click', fecharModalCliente);
btnSelecionarVeiculo.addEventListener('click', abrirModalVeiculo);
btnFecharModalVeiculo.addEventListener('click', fecharModalVeiculo);

buscarCliente.addEventListener('input', () => mostrarClientes(buscarCliente.value));
buscarVeiculo.addEventListener('input', () => mostrarVeiculos(buscarVeiculo.value));

modalCliente.addEventListener('click', (e) => {
    if (e.target === modalCliente) fecharModalCliente();
});
modalVeiculo.addEventListener('click', (e) => {
    if (e.target === modalVeiculo) fecharModalVeiculo();
});

btnNovaOS.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalFormOS,
        form: formOS,
        inputId: inputOSId,
        tituloEl: tituloModalOS,
        tituloTexto: 'Abertura de Ordem de Serviço',
        mensagemEl: divMensagemModal
    });

    clienteId.value = '';
    clienteNome.value = '';
    veiculoId.value = '';
    veiculoNome.value = '';
    document.getElementById('status').value = 'Aberta';
    btnSalvarOS.textContent = 'Abrir OS';

    secaoPecasOS.style.display = 'none';
});

async function abrirModalEditarOS(id) {
    try {
        const resposta = await fetch(`php/os.php?id=${id}`);
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            divMensagemLista.textContent = resultado.mensagem || 'Erro ao carregar detalhes da OS.';
            divMensagemLista.className = 'erro';
            return;
        }

        const os = resultado.dados;
        const pecas = resultado.pecas || [];

        abrirModalFormulario({
            modal: modalFormOS,
            form: formOS,
            inputId: inputOSId,
            tituloEl: tituloModalOS,
            tituloTexto: `Ordem de Serviço #${os.id}`,
            mensagemEl: divMensagemModal
        });

        inputOSId.value = os.id;
        clienteId.value = os.cliente_id;
        clienteNome.value = os.cliente_nome;
        veiculoId.value = os.veiculo_id;
        veiculoNome.value = `${os.placa} - ${os.marca} ${os.modelo}`;
        selectMecanico.value = os.mecanico_id;
        document.getElementById('entrada').value = String(os.data_entrada).split(' ')[0];
        document.getElementById('defeito').value = os.defeito;
        document.getElementById('status').value = os.status;
        btnSalvarOS.textContent = 'Salvar Alterações';

        await carregarVeiculos();
        await carregarCatalogoPecas();

        secaoPecasOS.style.display = 'block';
        const finalizada = os.status === 'Finalizada';
        formAdicionarPecaOS.style.display = finalizada ? 'none' : 'flex';

        renderizarPecasDaOS(pecas, finalizada);
    } catch (erro) {
        console.error('Erro ao abrir detalhes da OS:', erro);
        divMensagemLista.textContent = 'Erro de conexão com o servidor.';
        divMensagemLista.className = 'erro';
    }
}

function renderizarPecasDaOS(pecas, finalizada) {
    corpoTabelaPecasOS.innerHTML = '';

    if (pecas.length === 0) {
        exibirMensagemTabela(corpoTabelaPecasOS, 'Nenhuma peça adicionada a esta OS.', 5);
        totalPecasOS.textContent = 'Total em Peças: R$ 0,00';
        return;
    }

    let somaTotal = 0;

    pecas.forEach((item) => {
        somaTotal += Number(item.subtotal);

        const tr = document.createElement('tr');

        const tdPeca = document.createElement('td');
        tdPeca.textContent = `${item.codigo} - ${item.peca_nome}`;

        const tdQtd = document.createElement('td');
        tdQtd.textContent = item.quantidade;

        const tdUnit = document.createElement('td');
        tdUnit.textContent = formatarMoeda(item.valor_unitario);

        const tdSub = document.createElement('td');
        tdSub.textContent = formatarMoeda(item.subtotal);

        const tdAcao = document.createElement('td');
        if (!finalizada) {
            const btnRemover = document.createElement('button');
            btnRemover.type = 'button';
            btnRemover.className = 'btn-excluir';
            btnRemover.textContent = 'Remover';
            btnRemover.addEventListener('click', () => removerPecaDaOS(item.id));
            tdAcao.appendChild(btnRemover);
        } else {
            tdAcao.textContent = '-';
        }

        tr.appendChild(tdPeca);
        tr.appendChild(tdQtd);
        tr.appendChild(tdUnit);
        tr.appendChild(tdSub);
        tr.appendChild(tdAcao);

        corpoTabelaPecasOS.appendChild(tr);
    });

    totalPecasOS.textContent = `Total em Peças: ${formatarMoeda(somaTotal)}`;
}

configurarFechamentoModal(modalFormOS, btnFecharModalOS);

formOS.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviandoFormulario) return;

    const id = inputOSId.value.trim();
    const editando = id !== '';

    const payload = {
        cliente_id: clienteId.value,
        veiculo_id: veiculoId.value,
        mecanico_id: selectMecanico.value,
        entrada: document.getElementById('entrada').value,
        defeito: document.getElementById('defeito').value.trim(),
        status: document.getElementById('status').value
    };

    if (editando) {
        payload.id = Number(id);
    }

    enviandoFormulario = true;
    btnSalvarOS.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

    try {
        const resposta = await fetch('php/os.php', {
            method: editando ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarOrdensServico();

            if (!editando && resultado.id) {
                await abrirModalEditarOS(resultado.id);
                divMensagemModal.textContent = resultado.mensagem;
                divMensagemModal.className = 'sucesso';
            } else {
                setTimeout(() => {
                    modalFormOS.style.display = 'none';
                }, 800);
            }
        }
    } catch (erro) {
        console.error('Erro ao salvar OS:', erro);
        divMensagemModal.textContent = 'Erro de conexão com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarOS.disabled = false;
    }
});

btnAdicionarPecaOS.addEventListener('click', async () => {
    const osId = Number(inputOSId.value);
    const pecaId = Number(selectPecaOS.value);
    const quantidade = Number(inputPecaOSQtd.value);

    if (!osId) return;
    if (!pecaId) {
        divMensagemModal.textContent = 'Selecione uma peça para adicionar.';
        divMensagemModal.className = 'erro';
        return;
    }
    if (!quantidade || quantidade < 1) {
        divMensagemModal.textContent = 'Informe uma quantidade válida.';
        divMensagemModal.className = 'erro';
        return;
    }

    btnAdicionarPecaOS.disabled = true;
    try {
        const resposta = await fetch('php/os.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                acao: 'adicionar_peca',
                os_id: osId,
                peca_id: pecaId,
                quantidade: quantidade
            })
        });

        const resultado = await resposta.json();
        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            inputPecaOSQtd.value = 1;
            await abrirModalEditarOS(osId);
            await carregarOrdensServico();
            divMensagemModal.textContent = resultado.mensagem;
            divMensagemModal.className = 'sucesso';
        }
    } catch (erro) {
        divMensagemModal.textContent = 'Erro de conexão ao adicionar peça.';
        divMensagemModal.className = 'erro';
    } finally {
        btnAdicionarPecaOS.disabled = false;
    }
});

async function removerPecaDaOS(itemId) {
    const osId = Number(inputOSId.value);
    if (!osId) return;

    try {
        const resposta = await fetch('php/os.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                acao: 'remover_peca',
                item_id: Number(itemId)
            })
        });

        const resultado = await resposta.json();
        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await abrirModalEditarOS(osId);
            await carregarOrdensServico();
            divMensagemModal.textContent = resultado.mensagem;
            divMensagemModal.className = 'sucesso';
        }
    } catch (erro) {
        divMensagemModal.textContent = 'Erro de conexão ao remover peça.';
        divMensagemModal.className = 'erro';
    }
}

async function excluirOS(id) {
    excluirRegistro({
        url: 'php/os.php',
        id: id,
        descricao: `a Ordem de Serviço #${id}`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarOrdensServico
    });
}

document.addEventListener('DOMContentLoaded', () => {
    carregarOrdensServico();
    carregarClientes();
    carregarMecanicos();
});