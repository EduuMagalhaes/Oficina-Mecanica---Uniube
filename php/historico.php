<?php

require_once __DIR__ . '/functions.php';

function registraHistorico(string $usuario, string $acao, $sucesso){
    try {
        require __DIR__ . '/../db/conexao.php';

        $historico = $conexao->prepare(
        'INSERT INTO historico (acao, usuario, sucesso)
         VALUES (?, ?, ?)'
    );

    $hoje = new DateTime('today');

    $historico->execute([
        $acao,
        $usuario,
        $sucesso,                     
    ]);   

    } catch (Throwable $erro) {
    responderJSON(
        false,
        'Erro: ' . $erro->getMessage(),
        500
    );
}


}






?>