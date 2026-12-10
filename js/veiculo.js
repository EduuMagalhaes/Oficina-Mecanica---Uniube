const tbodyVeiculos = document.getElementById('tbody-veiculos');
const inputBuscaTabela = document.getElementById('buscar-veiculo-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormVeiculo = document.getElementById('modal-form-veiculo');
const formVeiculo = document.getElementById('form-veiculo');
const tituloModalVeiculo = document.getElementById('titulo-modal-veiculo');
const inputVeiculoId = document.getElementById('veiculo-id');
const divMensagemModal = document.getElementById('mensagem-modal-veiculo');
const btnSelecionarCliente = document.getElementById('btn-selecionar-cliente');
const modalSelecaoCliente = document.getElementById('modal-cliente');
const inputBuscarClienteModal = document.getElementById('buscar-cliente');
const divListaClientesModal = document.getElementById('lista-clientes');
const inputClienteId = document.getElementById('cliente_id');
const inputClienteNome = document.getElementById('cliente_nome');
const btnMovoVeiculo = document.getElementById('btn-novo-veiculo');
const btnFecharModalVeiculo = document.getElementById('btn-fechar-modal-veiculo');
const btnFecharModalCliente = document.getElementById('btn-fechar-modal-cliente');
const btnSalvarVeiculo = document.getElementById('btn-salvar-veiculo');

let listaVeiculos = [];
let listaClientes = [];
let enviandoFormulario = false;

async function carregarVeiculos() {
    try {
        const resposta = await fetch('php/veiculo.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(tbodyVeiculos, resultado.mensagem || 'Erro ao carregar veículos.', 7);
            return;
        }

        listaVeiculos = resultado.dados;
        renderizarTabelaVeiculos(listaVeiculos);
    } catch (erro) {
        exibirMensagemTabela(tbodyVeiculos, 'Erro de conexão com o servidor.', 8);
    }
}

function renderizarTabelaVeiculos(veiculos) {
    tbodyVeiculos.innerHTML = '';

    if (veiculos.length === 0) {
        exibirMensagemTabela(tbodyVeiculos, 'Nenhum veículo encontrado.', 7);
        return;
    }

    veiculos.forEach((v) => {
        const tr = document.createElement('tr');

        const tdPlaca = document.createElement('td');
        tdPlaca.textContent = v.placa;

        const tdMarca = document.createElement('td');
        tdMarca.textContent = v.marca;

        const tdModelo = document.createElement('td');
        tdModelo.textContent = v.modelo;

        const tdAno = document.createElement('td');
        tdAno.textContent = v.ano;

        const tdQuilometragem = document.createElement('td');
        tdQuilometragem.textContent = Number(v.quilometragem).toLocaleString('pt-BR') + ' km';

        const tdCliente = document.createElement('td');
        tdCliente.textContent = v.cliente_nome;

        tr.appendChild(tdPlaca);
        tr.appendChild(tdMarca);
        tr.appendChild(tdModelo);
        tr.appendChild(tdAno);
        tr.appendChild(tdQuilometragem);
        tr.appendChild(tdCliente);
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

btnMovoVeiculo.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalFormVeiculo,
        form: formVeiculo,
        inputId: inputVeiculoId,
        tituloEl: tituloModalVeiculo,
        tituloTexto: 'Novo Veículo',
        mensagemEl: divMensagemModal
    });
});

function abrirModalEditarVeiculo(id) {
    const veiculo = listaVeiculos.find((v) => Number(v.id) === Number(id));
    if (!veiculo) return;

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

configurarFechamentoModal(modalFormVeiculo, btnFecharModalVeiculo);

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

configurarFechamentoModal(modalSelecaoCliente, btnFecharModalCliente);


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

    enviandoFormulario = true;
    btnSalvarVeiculo.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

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
        console.error('Erro no envio de veículo:', erro);
        divMensagemModal.textContent = 'Erro ao comunicar com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarVeiculo.disabled = false;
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

document.addEventListener('DOMContentLoaded', () => {
    carregarVeiculos();
    carregarClientesParaSelecao();
});