const corpoTabela = document.getElementById('corpo-tabela-mecanicos');
const inputBuscaTabela = document.getElementById('buscar-mecanico-tabela');
const divMensagemLista = document.getElementById('mensagem-lista');
const modalFormMecanico = document.getElementById('modal-form-mecanico');
const tituloModalMecanico = document.getElementById('titulo-modal-mecanico');
const formMecanico = document.getElementById('form-mecanico');
const inputMecanicoId = document.getElementById('mecanico-id');
const inputTelefone = document.getElementById('telefone');
const btnSalvarMecanico = document.getElementById('btn-mecanico');
const divMensagemModal = document.getElementById('mensagem-modal-mecanico');
const btnNovoMecanico = document.getElementById('btn-novo-mecanico');
const btnFecharModalMecanico = document.getElementById('btn-fechar-modal-mecanico');

let listaMecanicos = [];
let enviandoFormulario = false;

async function carregarMecanicos() {
    try {
        const resposta = await fetch('php/mecanico.php');
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso) {
            exibirMensagemTabela(corpoTabela, resultado.mensagem || 'Erro ao carregar mecânicos.', 6);
            return;
        }

        listaMecanicos = resultado.dados;
        renderizarTabelaMecanicos(listaMecanicos);
    } catch (erro) {
        exibirMensagemTabela(corpoTabela, 'Erro de conexão com o servidor.', 6);
    }
}

function renderizarTabelaMecanicos(mecanicos) {
    corpoTabela.innerHTML = '';

    if (mecanicos.length === 0) {
        exibirMensagemTabela(corpoTabela, 'Nenhum mecânico encontrado.', 6);
        return;
    }

    mecanicos.forEach((m) => {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = m.nome;

        const tdEspecialidade = document.createElement('td');
        tdEspecialidade.textContent = m.especialidade;

        const tdTelefone = document.createElement('td');
        tdTelefone.textContent = formatarTelefone(m.telefone);

        const tdAdmissao = document.createElement('td');
        tdAdmissao.textContent = formatarData(m.data_admissao);

        const tdValorHora = document.createElement('td');
        tdValorHora.textContent = formatarMoeda(m.valor_hora);

        const tdAcoes = document.createElement('td');

        tr.appendChild(tdNome);
        tr.appendChild(tdEspecialidade);
        tr.appendChild(tdTelefone);
        tr.appendChild(tdAdmissao);
        tr.appendChild(tdValorHora);
        tr.appendChild(criarCelulaAcoes(
            () => abrirModalEditarMecanico(m.id),
            () => excluirMecanico(m.id, m.nome)
        ));

        corpoTabela.appendChild(tr);
    });
}

inputBuscaTabela.addEventListener('input', () => {
    const termo = inputBuscaTabela.value.toLowerCase().trim();
    const termoNumerico = termo.replace(/\D/g, '');

    const filtrados = listaMecanicos.filter((m) =>
        m.nome.toLowerCase().includes(termo) ||
        m.especialidade.toLowerCase().includes(termo) ||
        (termoNumerico !== '' && m.telefone.includes(termoNumerico))
    );

    renderizarTabelaMecanicos(filtrados);
});

btnNovoMecanico.addEventListener('click', () => {
    abrirModalFormulario({
        modal: modalFormMecanico,
        form: formMecanico,
        inputId: inputMecanicoId,
        tituloEl: tituloModalMecanico,
        tituloTexto: 'Novo Mecânico',
        mensagemEl: divMensagemModal
    });
});

function abrirModalEditarMecanico(id) {
    const mecanico = listaMecanicos.find((m) => Number(m.id) === Number(id));
    if (!mecanico) return;

    abrirModalFormulario({
        modal: modalFormMecanico,
        form: formMecanico,
        inputId: inputMecanicoId,
        tituloEl: tituloModalMecanico,
        tituloTexto: 'Editar Mecânico',
        mensagemEl: divMensagemModal
    });

    inputMecanicoId.value = mecanico.id;
    document.getElementById('nome').value = mecanico.nome;
    document.getElementById('especialidade').value = mecanico.especialidade;
    document.getElementById('telefone').value = mecanico.telefone;
    document.getElementById('data_admissao').value = String(mecanico.data_admissao).split(' ')[0];
    document.getElementById('valor_hora').value = Number(mecanico.valor_hora).toFixed(2);
}

configurarFechamentoModal(modalFormMecanico, btnFecharModalMecanico);

formMecanico.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviandoFormulario) return;

    const id = inputMecanicoId.value.trim();
    const editando = id !== '';

    const payload = {
        nome: document.getElementById('nome').value.trim(),
        especialidade: document.getElementById('especialidade').value.trim(),
        telefone: document.getElementById('telefone').value.trim(),
        data_admissao: document.getElementById('data_admissao').value,
        valor_hora: document.getElementById('valor_hora').value
    };

    if (editando) {
        payload.id = Number(id);
    }

    enviandoFormulario = true;
    btnSalvarMecanico.disabled = true;
    divMensagemModal.textContent = 'Salvando...';
    divMensagemModal.className = '';

    try {
        const resposta = await fetch('php/mecanico.php', {
            method: editando ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const resultado = await resposta.json();

        divMensagemModal.textContent = resultado.mensagem;
        divMensagemModal.className = resultado.sucesso ? 'sucesso' : 'erro';

        if (resultado.sucesso) {
            await carregarMecanicos();
            setTimeout(() => {
                modalFormMecanico.style.display = 'none';
            }, 800);
        }
    } catch (erro) {
        console.error('Erro no envio de mecânico:', erro);
        divMensagemModal.textContent = 'Erro de conexão com o servidor.';
        divMensagemModal.className = 'erro';
    } finally {
        enviandoFormulario = false;
        btnSalvarMecanico.disabled = false;
    }
});

async function excluirMecanico(id, nome) {
    excluirRegistro({
        url: 'php/mecanico.php',
        id: id,
        descricao: `o mecânico "${nome}"`,
        mensagemEl: divMensagemLista,
        aoSucesso: carregarMecanicos
    });
}

document.addEventListener('DOMContentLoaded', () => {
    carregarMecanicos();
});