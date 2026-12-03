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
    } catch (erro) {
        window.location.href = 'login.html';
    }
}

async function sair() {
    await fetch('php/logout.php');
    window.location.href = 'login.html';
}

verificarSessao();