const corpoTabela = document.getElementById('corpo-tabela-usuarios');
const inputBuscaTabela = document.getElementById('buscar-usuario-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormUsuario = document.getElementById('modal-form-usuario');
const tituloModalUsuario = document.getElementById('titulo-modal-usuario');
const formUsuario = document.getElementById('form-usuario');
const inputUsuarioId = document.getElementById('usuario-id');
const inputSenha = document.getElementById('senha');
const labelSenha = document.getElementById('label-senha');
const ajudaSenha = document.getElementById('ajuda-senha');
const btnSalvarUsuario = document.getElementById('btn-usuario');
const divMensagemModal = document.getElementById('mensagem-modal-usuario');
const btnNovoUsuario = document.getElementById('btn-novo-usuario');
const btnFecharModalForm = document.getElementById('btn-fechar-modal-usuario');

let listaUsuarios = [];
let enviandoFormulario = false;

async function carregarUsuarios() {
    try {
        const resposta = await fetch('php/usuario.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(corpoTabela, resultado.mensagem || 'Erro ao carregar usuários.', 4);
            return;
        }

        listaUsuarios = resultado.dados;
        renderizarTabelaUsuarios(listaUsuarios);
    } catch (erro) {
        exibirMensagemTabela(corpoTabela, 'Erro de conexão com o servidor.', 4);
    }
}

function renderizarTabelaUsuarios(usuarios) {
    corpoTabela.innerHTML = '';

    if (usuarios.length === 0) {
        exibirMensagemTabela(corpoTabela, 'Nenhum usuário encontrado.', 4);
        return;
    }

    usuarios.forEach((u) => {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = u.nome;

        const tdEmail = document.createElement('td');
        tdEmail.textContent = u.email;

        const tdTipo = document.createElement('td');
        tdTipo.textContent = formatarTipoUsuario(u.tipo);

        tr.appendChild(tdNome);
        tr.appendChild(tdEmail);
        tr.appendChild(tdTipo);
        tr.appendChild(
            criarCelulaAcoes(
                () => abrirModalEditarUsuario(u.id),
                () => excluirUsuario(u.id, u.nome)
            )
        );

        corpoTabela.appendChild(tr);
    });
}

inputBuscaTabela.addEventListener('input', () => {
    const termo = inputBuscaTabela.value.trim().toLowerCase();

    const filtrados = listaUsuarios.filter((u) =>
        u.nome.toLowerCase().includes(termo) ||
        u.email.toLowerCase().includes(termo) ||
        formatarTipoUsuario(u.tipo).toLowerCase().includes(termo)
    );

    renderizarTabelaUsuarios(filtrados);
});

btnNovoUsuario.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalFormUsuario,
        form: formUsuario,
        inputId: inputUsuarioId,
        tituloEl: tituloModalUsuario,
        tituloTexto: 'Novo Usuário',
        mensagemEl: divMensagemModal
    });
});

function abrirModalEditarUsuario(id) {
    const usuario = listaUsuarios.find((u) => Number(u.id) === Number(id));
    if (!usuario) return;

    divMensagemLista.textContent = '';
    divMensagemLista.className = '';

    abrirModalFormulario({
        modal: modalFormUsuario,
        form: formUsuario,
        inputId: inputUsuarioId,
        tituloEl: tituloModalUsuario,
        tituloTexto: 'Editar Usuário',
        mensagemEl: divMensagemModal
    });

    inputUsuarioId.value = usuario.id;
    document.getElementById('nome').value = usuario.nome;
    document.getElementById('email').value = usuario.email;
    document.getElementById('tipo').value = usuario.tipo;

    inputSenha.value = '';
    inputSenha.required = false;
    labelSenha.textContent = 'Nova Senha (opcional):';
    ajudaSenha.textContent = 'Deixe em branco para manter a senha atual.';
}

configurarFechamentoModal(modalFormUsuario, btnFecharModalForm);

formUsuario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviandoFormulario) return;

    const id = inputUsuarioId.value.trim();
    const editando = id !== '';

    const payload = {
        nome: document.getElementById('nome').value.trim(),
        email: document.getElementById('email').value.trim(),
        senha: inputSenha.value,
        tipo: document.getElementById('tipo').value
    };

    if (editando) {
        payload.id = Number(id);
    }

    enviandoFormulario = true;
    btnSalvarUsuario.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

    try {
        const resposta = await fetch('php/usuario.php', {
            method: editando ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarUsuarios();
            setTimeout(() => {
                modalFormUsuario.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        console.error('Erro no envio de usuário:', erro);
        divMensagemModal.textContent = 'Erro de conexão com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarUsuario.disabled = false;
    }
});

async function excluirUsuario(id, nome) {
    excluirRegistro({
        url: 'php/usuario.php',
        id: id,
        descricao: `o usuário "${nome}"`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarUsuarios
    });
}

document.addEventListener('DOMContentLoaded', () => {
    carregarUsuarios();
});