let listaClientes = [];

const tbodyClientes = document.getElementById('tbody-clientes');
const inputBusca = document.getElementById('buscar-cliente-tabela');
const modalCliente = document.getElementById('modal-form-cliente');
const formCliente = document.getElementById('form-cliente');
const tituloModal = document.getElementById('titulo-modal-cliente');
const inputId = document.getElementById('cliente-id');
const divMensagemModal = document.getElementById('mensagem');
const divMensagemLista = document.getElementById('mensagem-lista');

async function carregarClientes() {
    try {
        const resposta = await fetch('php/cliente.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(tbodyClientes, resultado.mensagem || 'Erro ao carregar clientes.', 7);
            return;
        }

        listaClientes = resultado.dados;
        renderizarTabela(listaClientes);
    } catch (erro) {
        exibirMensagemTabela(tbodyClientes, 'Erro de conexão com o servidor.', 7);
    }
}

function renderizarTabela(clientes) {
    if (clientes.length === 0) {
        exibirMensagemTabela(tbodyClientes, 'Nenhum cliente encontrado.', 7);
        return;
    }

    tbodyClientes.innerHTML = '';

    clientes.forEach((cliente) => {
        const tr = document.createElement('tr');

        tr.appendChild(criarCelulaTexto(cliente.id));
        tr.appendChild(criarCelulaTexto(cliente.nome));
        tr.appendChild(criarCelulaTexto(formatarCPF(cliente.cpf)));
        tr.appendChild(criarCelulaTexto(formatarTelefone(cliente.telefone)));
        tr.appendChild(criarCelulaTexto(cliente.email));
        tr.appendChild(criarCelulaTexto(cliente.endereco));
        tr.appendChild(
            criarCelulaAcoes(
                () => abrirModalEditarCliente(cliente.id),
                () => excluirCliente(cliente.id, cliente.nome)
            )
        );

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

document.getElementById('btn-novo-cliente').addEventListener('click', () => {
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

configurarFechamentoModal(modalCliente, document.getElementById('btn-fechar-modal-cliente'));

formCliente.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const id = inputId.value.trim();
    const ehEdicao = id !== '';

    const payload = {
        nome: document.getElementById('nome').value,
        cpf: document.getElementById('cpf').value,
        telefone: document.getElementById('telefone').value,
        email: document.getElementById('email').value,
        endereco: document.getElementById('endereco').value
    };

    if (ehEdicao) {
        payload.id = id;
    }

    try {
        const resposta = await fetch('php/cliente.php', {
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
            await carregarClientes();
            setTimeout(() => {
                modalCliente.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        divMensagemModal.textContent = 'Erro ao comunicar com o servidor.';
        divMensagemModal.className = 'erro';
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

carregarClientes();