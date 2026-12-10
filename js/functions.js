let timeoutMensagem = null;

function exibirMensagemTabela(tbody, mensagem, colunas) {
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.textContent = mensagem;
    td.colSpan = colunas;
    tr.appendChild(td);
    tbody.appendChild(tr);
}

function exibirMensagemTemporaria(elemento, texto, tipo = 'sucesso', tempoMs = 3500) {
    if (!elemento) return;

    clearTimeout(timeoutMensagem);
    elemento.textContent = texto;
    elemento.className = tipo;

    if (tempoMs > 0) {
        timeoutMensagem = setTimeout(() => {
            elemento.textContent = '';
            elemento.className = '';
        }, tempoMs);
    }
}

function criarCelulaAcoes(onEditar, onExcluir) {
    const td = document.createElement('td');
    td.className = 'acoes-tabela';

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn-editar';
    btnEditar.textContent = 'Editar';
    btnEditar.addEventListener('click', onEditar);

    const btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.className = 'btn-excluir';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.addEventListener('click', onExcluir);

    td.appendChild(btnEditar);
    td.appendChild(btnExcluir);
    return td;
}

function formatarCPF(cpf) {
    if (!cpf) return '';
    return String(cpf).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

function formatarTelefone(tel) {
    if (!tel) return '';
    const limpo = String(tel).replace(/\D/g, '');
    if (limpo.length === 11) {
        return limpo.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    }
    return limpo.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
}

function abrirModalFormulario({ modal, form, inputId, tituloEl, tituloTexto, mensagemEl }) {
    form.reset();
    if (inputId) inputId.value = '';
    if (tituloEl) tituloEl.textContent = tituloTexto;
    if (mensagemEl) {
        mensagemEl.textContent = '';
        mensagemEl.className = '';
    }
    modal.style.display = 'flex';
}

function configurarFechamentoModal(modal, btnFechar = null) {
    const botao = btnFechar || modal.querySelector('.btn-fechar-modal, .fechar-modal');

    if (botao) {
        botao.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    modal.addEventListener('mousedown', (evento) => {
        if (evento.target === modal) {
            modal.style.display = 'none';
        }
    });
}

async function excluirRegistro({ url, id, descricao, mensagemEl, aoSucesso }) {
    const confirmado = await confirmarAcao(`Tem certeza que deseja excluir ${descricao}?`);
    if (!confirmado) {
        return;
    }

    try {
        const resposta = await fetch(url, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ id: String(id) })
        });

        const resultado = await resposta.json();

        exibirMensagemTemporaria(
            mensagemEl,
            resultado.mensagem,
            resultado.sucesso ? 'sucesso' : 'erro'
        );

        if (resultado.sucesso && typeof aoSucesso === 'function') {
            await aoSucesso();
        }
    } catch (erro) {
        if (mensagemEl) {
            mensagemEl.textContent = 'Erro ao comunicar com o servidor.';
            mensagemEl.className = 'erro';
        }
    }
}

function confirmarAcao(mensagem) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal aberto';

        const conteudo = document.createElement('div');
        conteudo.className = 'modal-conteudo modal-confirmacao';

        const topo = document.createElement('div');
        topo.className = 'modal-topo';

        const titulo = document.createElement('h3');
        titulo.textContent = 'Confirmação';
        titulo.style.color = '#1f3a5f';

        const btnFechar = document.createElement('button');
        btnFechar.type = 'button';
        btnFechar.className = 'btn-fechar-modal';
        btnFechar.innerHTML = '&times;';

        topo.appendChild(titulo);
        topo.appendChild(btnFechar);

        const texto = document.createElement('p');
        texto.textContent = mensagem;

        const acoes = document.createElement('div');
        acoes.className = 'modal-acoes';

        const btnCancelar = document.createElement('button');
        btnCancelar.type = 'button';
        btnCancelar.className = 'btn-secundario';
        btnCancelar.textContent = 'Cancelar';

        const btnConfirmar = document.createElement('button');
        btnConfirmar.type = 'button';
        btnConfirmar.className = 'btn-excluir';
        btnConfirmar.textContent = 'Excluir';

        acoes.appendChild(btnCancelar);
        acoes.appendChild(btnConfirmar);

        conteudo.appendChild(topo);
        conteudo.appendChild(texto);
        conteudo.appendChild(acoes);
        overlay.appendChild(conteudo);
        document.body.appendChild(overlay);

        const finalizar = (confirmado) => {
            overlay.remove();
            resolve(confirmado);
        };

        btnConfirmar.addEventListener('click', () => finalizar(true));
        btnCancelar.addEventListener('click', () => finalizar(false));
        btnFechar.addEventListener('click', () => finalizar(false));
        overlay.addEventListener('mousedown', (e) => {
            if (e.target === overlay) finalizar(false);
        });
    });
}

function formatarData(dataISO) {
    if (!dataISO) return '';
    const apenasData = String(dataISO).split(' ')[0];
    const partes = apenasData.split('-');
    if (partes.length !== 3) return dataISO;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarMoeda(valor) {
    const numero = Number(valor);
    if (Number.isNaN(numero)) return valor;
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarTipoUsuario(tipo) {
    if (tipo === 'admin') return 'Administrador';
    if (tipo === 'mecanico') return 'Mecânico';
    return tipo;
}