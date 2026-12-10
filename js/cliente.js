const tbodyClientes = document.getElementById('tbody-clientes');
const inputBusca = document.getElementById('buscar-cliente-tabela');
const modalCliente = document.getElementById('modal-form-cliente');
const formCliente = document.getElementById('form-cliente');
const tituloModal = document.getElementById('titulo-modal-cliente');
const inputId = document.getElementById('cliente-id');
const divMensagemModal = document.getElementById('mensagem-modal-cliente');
const divMensagemLista = document.getElementById('mensagem-lista');
const btnNovoCliente = document.getElementById('btn-novo-cliente');
const btnFecharModalCliente = document.getElementById('btn-fechar-modal-cliente');
const btnSalvarCliente = document.getElementById('btn-salvar-cliente');

let listaClientes = [];
let enviandoFormulario = false;

async function carregarClientes() {
    try {
        const resposta = await fetch('php/cliente.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(tbodyClientes, resultado.mensagem || 'Erro ao carregar clientes.', 6);
            return;
        }

        listaClientes = resultado.dados;
        renderizarTabelaClientes(listaClientes);
    } catch (erro) {
        exibirMensagemTabela(tbodyClientes, 'Erro de conexão com o servidor.', 7);
    }
}

function renderizarTabelaClientes(clientes) {
    tbodyClientes.innerHTML = '';

    if (clientes.length === 0) {
        exibirMensagemTabela(tbodyClientes, 'Nenhum cliente encontrado.', 6);
        return;
    }

    clientes.forEach((c) => {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = c.nome;

        const tdCPF = document.createElement('td');
        tdCPF.textContent = formatarCPF(c.cpf);

        const tdTelefone = document.createElement('td');
        tdTelefone.textContent = formatarTelefone(c.telefone);

        const tdEmail = document.createElement('td');
        tdEmail.textContent = c.email;

        const tdEndereco = document.createElement('td');
        tdEndereco.textContent = c.endereco;

        tr.appendChild(tdNome);
        tr.appendChild(tdCPF);
        tr.appendChild(tdTelefone);
        tr.appendChild(tdEmail);
        tr.appendChild(tdEndereco);
        tr.appendChild(criarCelulaAcoes(
            () => abrirModalEditarCliente(c.id),
            () => excluirCliente(c.id, c.nome)
        ));

        tbodyClientes.appendChild(tr);
    });
}

inputBusca.addEventListener('input', () => {
    const termo = inputBusca.value.toLowerCase().trim();
    const termoNumerico = termo.replace(/\D/g, '');

    const filtrados = listaClientes.filter((c) =>
        c.nome.toLowerCase().includes(termo) ||
        (termoNumerico !== '' && c.cpf.includes(termoNumerico)) ||
        (termoNumerico !== '' && c.telefone.includes(termoNumerico))
    );

    renderizarTabela(filtrados);
});

btnNovoCliente.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalCliente,
        form: formCliente,
        inputId: inputId,
        tituloEl: tituloModal,
        tituloTexto: 'Novo Cliente',
        mensagemEl: divMensagemModal
    });
});

function abrirModalEditarCliente(id) {
    const cliente = listaClientes.find((c) => Number(c.id) === Number(id));
    if (!cliente) return;

    abrirModalFormulario({
        modal: modalCliente,
        form: formCliente,
        inputId: inputId,
        tituloEl: tituloModal,
        tituloTexto: 'Editar Cliente',
        mensagemEl: divMensagemModal
    });

    inputId.value = cliente.id;
    document.getElementById('nome').value = cliente.nome;
    document.getElementById('cpf').value = cliente.cpf;
    document.getElementById('telefone').value = cliente.telefone;
    document.getElementById('email').value = cliente.email;
    document.getElementById('endereco').value = cliente.endereco || '';
}

configurarFechamentoModal(modalCliente, btnFecharModalCliente);

formCliente.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviandoFormulario) return;

    const id = inputId.value.trim();
    const eEdicao = id !== '';

    const payload = {
        nome: document.getElementById('nome').value,
        cpf: document.getElementById('cpf').value,
        telefone: document.getElementById('telefone').value,
        email: document.getElementById('email').value,
        endereco: document.getElementById('endereco').value
    };

    if (eEdicao) {
        payload.id = id;
    }

    enviandoFormulario = true;
    btnSalvarCliente.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

    try {
        const resposta = await fetch('php/cliente.php', {
            method: eEdicao ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarClientes();
            setTimeout(() => {
                modalCliente.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        divMensagemModal.textContent = 'Erro ao comunicar com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarCliente.disabled = false;
    }
});

function excluirCliente(id, nome) {
    excluirRegistro({
        url: 'php/cliente.php',
        id: id,
        descricao: `o cliente "${nome}"`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarClientes
    });
}

document.addEventListener('DOMContentLoaded', () => {
    carregarClientes();
});