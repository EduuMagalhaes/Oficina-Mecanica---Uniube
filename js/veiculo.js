let listaVeiculos = [];
let listaClientes = [];

const tbodyVeiculos = document.getElementById('tbody-veiculos');
const inputBuscaTabela = document.getElementById('buscar-veiculo-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormVeiculo = document.getElementById('modal-form-veiculo');
const formVeiculo = document.getElementById('form-veiculo');
const tituloModalVeiculo = document.getElementById('titulo-modal-veiculo');
const inputVeiculoId = document.getElementById('veiculo-id');
const divMensagemModal = document.getElementById('mensagem');
const btnSelecionarCliente = document.getElementById('btn-selecionar-cliente');
const modalSelecaoCliente = document.getElementById('modal-cliente');
const inputBuscarClienteModal = document.getElementById('buscar-cliente');
const divListaClientesModal = document.getElementById('lista-clientes');
const inputClienteId = document.getElementById('cliente_id');
const inputClienteNome = document.getElementById('cliente_nome');

async function carregarVeiculos() {
    try {
        const resposta = await fetch('php/veiculo.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(tbodyVeiculos, resultado.mensagem || 'Erro ao carregar veículos.', 8);
            return;
        }

        listaVeiculos = resultado.dados;
        renderizarTabelaVeiculos(listaVeiculos);
    } catch (erro) {
        exibirMensagemTabela(tbodyVeiculos, 'Erro de conexão com o servidor.', 8);
    }
}

function renderizarTabelaVeiculos(veiculos) {
    if (veiculos.length === 0) {
        exibirMensagemTabela(tbodyVeiculos, 'Nenhum veículo encontrado.', 8);
        return;
    }

    tbodyVeiculos.innerHTML = '';

    veiculos.forEach((v) => {
        const tr = document.createElement('tr');

        const tdPlaca = criarCelulaTexto(v.placa);
        tdPlaca.className = 'nowrap';

        const kmFormatado = Number(v.quilometragem).toLocaleString('pt-BR') + ' km';

        tr.appendChild(criarCelulaTexto(v.id));
        tr.appendChild(tdPlaca);
        tr.appendChild(criarCelulaTexto(v.marca));
        tr.appendChild(criarCelulaTexto(v.modelo));
        tr.appendChild(criarCelulaTexto(v.ano));
        tr.appendChild(criarCelulaTexto(kmFormatado));
        tr.appendChild(criarCelulaTexto(v.cliente_nome));
        tr.appendChild(
            criarCelulaAcoes(
                () => abrirModalEditarVeiculo(v.id),
                () => excluirVeiculo(v.id, `${v.marca} ${v.modelo} (${v.placa})`)
            )
        );

        tbodyVeiculos.appendChild(tr);
    });
}

inputBuscaTabela.addEventListener('input', () => {
    const termo = inputBuscaTabela.value.toLowerCase().trim();

    const filtrados = listaVeiculos.filter((v) =>
        v.placa.toLowerCase().includes(termo) ||
        v.marca.toLowerCase().includes(termo) ||
        v.modelo.toLowerCase().includes(termo) ||
        v.cliente_nome.toLowerCase().includes(termo) ||
        String(v.ano).includes(termo)
    );

    renderizarTabelaVeiculos(filtrados);
});

document.getElementById('btn-novo-veiculo').addEventListener('click', () => {
    divMensagemLista.textContent = '';
    divMensagemLista.className = '';

    abrirModalFormulario({
        modal: modalFormVeiculo,
        form: formVeiculo,
        inputId: inputVeiculoId,
        tituloEl: tituloModalVeiculo,
        tituloTexto: 'Novo Veículo',
        mensagemEl: divMensagemModal
    });

    inputClienteId.value = '';
    inputClienteNome.value = '';
});

function abrirModalEditarVeiculo(id) {
    const veiculo = listaVeiculos.find((v) => Number(v.id) === Number(id));
    if (!veiculo) return;

    divMensagemLista.textContent = '';
    divMensagemLista.className = '';

    abrirModalFormulario({
        modal: modalFormVeiculo,
        form: formVeiculo,
        inputId: inputVeiculoId,
        tituloEl: tituloModalVeiculo,
        tituloTexto: 'Editar Veículo',
        mensagemEl: divMensagemModal
    });

    inputVeiculoId.value = veiculo.id;
    document.getElementById('placa').value = veiculo.placa;
    document.getElementById('marca').value = veiculo.marca;
    document.getElementById('modelo').value = veiculo.modelo;
    document.getElementById('ano').value = veiculo.ano;
    document.getElementById('quilometragem').value = veiculo.quilometragem;
    inputClienteId.value = veiculo.cliente_id;
    inputClienteNome.value = veiculo.cliente_nome;
}

configurarFechamentoModal(modalFormVeiculo, document.getElementById('btn-fechar-modal-veiculo'));

async function carregarClientesParaSelecao() {
    try {
        const resposta = await fetch('php/cliente.php');
        const resultado = await resposta.json();

        if (resposta.ok && resultado.sucesso) {
            listaClientes = resultado.dados;
            renderizarClientesModal('');
        }
    } catch (erro) {
        console.error('Erro ao carregar clientes:', erro);
    }
}

function renderizarClientesModal(termo) {
    divListaClientesModal.innerHTML = '';

    const busca = termo.toLowerCase().trim();
    const buscaNumerica = busca.replace(/\D/g, '');

    const filtrados = listaClientes.filter((c) =>
        c.nome.toLowerCase().includes(busca) ||
        (buscaNumerica !== '' && c.cpf.includes(buscaNumerica))
    );

    if (filtrados.length === 0) {
        const vazio = document.createElement('p');
        vazio.className = 'cliente-item';
        vazio.textContent = 'Nenhum cliente encontrado.';
        divListaClientesModal.appendChild(vazio);
        return;
    }

    filtrados.forEach((cliente) => {
        const item = document.createElement('div');
        item.className = 'cliente-item';
        item.textContent = `${cliente.nome} — CPF: ${formatarCPF(cliente.cpf)}`;

        item.addEventListener('click', () => {
            inputClienteId.value = cliente.id;
            inputClienteNome.value = cliente.nome;
            modalSelecaoCliente.style.display = 'none';
        });

        divListaClientesModal.appendChild(item);
    });
}

btnSelecionarCliente.addEventListener('click', () => {
    inputBuscarClienteModal.value = '';
    renderizarClientesModal('');
    modalSelecaoCliente.style.display = 'flex';
    inputBuscarClienteModal.focus();
});

inputBuscarClienteModal.addEventListener('input', () => {
    renderizarClientesModal(inputBuscarClienteModal.value);
});

configurarFechamentoModal(modalSelecaoCliente, document.getElementById('btn-fechar-modal-cliente'));

formVeiculo.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    if (!inputClienteId.value) {
        divMensagemModal.textContent = 'Selecione o cliente proprietário do veículo.';
        divMensagemModal.className = 'erro';
        return;
    }

    const id = inputVeiculoId.value.trim();
    const ehEdicao = id !== '';

    const payload = {
        placa: document.getElementById('placa').value.toUpperCase(),
        marca: document.getElementById('marca').value,
        modelo: document.getElementById('modelo').value,
        ano: document.getElementById('ano').value,
        quilometragem: document.getElementById('quilometragem').value,
        cliente_id: inputClienteId.value
    };

    if (ehEdicao) {
        payload.id = id;
    }

    try {
        const resposta = await fetch('php/veiculo.php', {
            method: ehEdicao ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarVeiculos();
            setTimeout(() => {
                modalFormVeiculo.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        divMensagemModal.textContent = 'Erro ao comunicar com o servidor.';
        divMensagemModal.className = 'erro';
    }
});

function excluirVeiculo(id, descricao) {
    excluirRegistro({
        url: 'php/veiculo.php',
        id: id,
        descricao: `o veículo "${descricao}"`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarVeiculos
    });
}

carregarVeiculos();
carregarClientesParaSelecao();