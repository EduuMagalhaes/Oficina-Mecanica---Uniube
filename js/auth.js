async function verificarSessao() {
    try {
        const resposta = await fetch('php/sessao.php');

        if (!resposta.ok) {
            window.location.href = 'login.html';
        }
        const dados = await resposta.json();
        const elementoUsuario = document.getElementById('usuario-logado');

        if (elementoUsuario && dados.usuario) {
            elementoUsuario.textContent = `Olá, ${dados.usuario}`;
        }

        if (dados.tipo !== 'admin') {
            const paginaAtual = window.location.pathname.split('/').pop();

            if (paginaAtual === 'mecanico.html' || paginaAtual === 'usuario.html') {
                window.location.href = 'index.html';
                return;
            }

            document.querySelectorAll('nav a[href="mecanico.html"], nav a[href="usuario.html"]').forEach((link) => {
                link.parentElement.style.display = 'none';
            });
        }
        document.body.style.display = 'block';

    } catch (erro) {
        window.location.href = 'login.html';
    }
}

async function sair() {
    await fetch('php/logout.php');
    window.location.href = 'login.html';
}

verificarSessao();