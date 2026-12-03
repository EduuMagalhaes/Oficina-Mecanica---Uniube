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
const divMensagemModal = document.getElementById('mensagem-modal');
const btnNovoUsuario = document.getElementById('btn-novo-usuario');
const btnFecharModalForm = document.getElementById('btn-fechar-modal-form');

let listaUsuarios = [];
let enviandoFormulario = false;

function formatarTipoUsuario(tipo) {
    if (tipo === 'admin') return 'Administrador';
    if (tipo === 'mecanico') return 'Mecânico';
    return tipo;
}

function fecharModalUsuario() {
    modalFormUsuario.classList.remove('ativo', 'aberta', 'aberto', 'visivel');
    modalFormUsuario.style.display = '';
}

function mostrarMensagemLista(texto, classe, duracao = 4000) {
    divMensagemLista.textContent = texto;
    divMensagemLista.className = classe;
    if (duracao > 0) {
        setTimeout(() => {
            divMensagemLista.textContent = '';
            divMensagemLista.className = '';
        }, duracao);
    }
}

async function carregarUsuarios() {
    try {
        const resposta = await fetch('php/usuario.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(corpoTabela, 4, resultado.mensagem || 'Erro ao carregar usuários.');
            return;
        }

        listaUsuarios = resultado.dados || [];
        renderizarTabelaUsuarios(listaUsuarios);
    } catch (erro) {
        exibirMensagemTabela(corpoTabela, 4, 'Erro de conexão com o servidor.');
    }
}

function renderizarTabelaUsuarios(usuarios) {
    corpoTabela.innerHTML = '';

    if (usuarios.length === 0) {
        exibirMensagemTabela(corpoTabela, 4, 'Nenhum usuário encontrado.');
        return;
    }

    usuarios.forEach((u) => {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = u.nome;

        const tdEmail = document.createElement('td');
        tdEmail.textContent = u.email;

        const tdTipo = document.createElement('td');
        tdTipo.className = 'nowrap';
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
    const termo = normalizarTexto(inputBuscaTabela.value);
    const filtrados = listaUsuarios.filter((u) => {
        const nome = normalizarTexto(u.nome);
        const email = normalizarTexto(u.email);
        const tipo = normalizarTexto(formatarTipoUsuario(u.tipo));
        return nome.includes(termo) || email.includes(termo) || tipo.includes(termo);
    });
    renderizarTabelaUsuarios(filtrados);
});

function abrirModalNovo() {
    divMensagemLista.textContent = '';
    divMensagemLista.className = '';

    abrirModalFormulario({
        modal: modalFormUsuario,
        form: formUsuario,
        inputId: inputUsuarioId,
        tituloEl: tituloModalUsuario,
        tituloTexto: 'Novo Usuário',
        mensagemEl: divMensagemModal
    });

    inputSenha.required = true;
    labelSenha.textContent = 'Senha:';
    ajudaSenha.textContent = '';
}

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

btnNovoUsuario.addEventListener('click', abrirModalNovo);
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

        if (!resposta.ok || !resultado.sucesso) {
            divMensagemModal.textContent = resultado.mensagem || 'Erro ao salvar usuário.';
            divMensagemModal.className = 'erro';
            return;
        }

        fecharModalUsuario();
        mostrarMensagemLista(resultado.mensagem, 'sucesso');
        await carregarUsuarios();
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
    const confirmado = await confirmarAcao(
        `Tem certeza que deseja excluir o usuário "${nome}"? Esta ação não poderá ser desfeita.`
    );
    if (!confirmado) return;

    try {
        const resposta = await fetch('php/usuario.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: Number(id) })
        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            mostrarMensagemLista(resultado.mensagem || 'Erro ao excluir usuário.', 'erro', 5000);
            return;
        }

        mostrarMensagemLista(resultado.mensagem, 'sucesso');
        await carregarUsuarios();
    } catch (erro) {
        mostrarMensagemLista('Erro de conexão com o servidor.', 'erro', 5000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    carregarUsuarios();
});