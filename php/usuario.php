<?php
require_once __DIR__ . '/functions.php';

exigirAdmin();

require __DIR__ . '/../db/conexao.php';

$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            $consulta = $conexao->prepare(
                'SELECT id, nome, email, tipo FROM usuarios ORDER BY nome ASC'
            );
            $consulta->execute();
            $usuarios = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $usuarios
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao listar usuários.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['nome', 'email', 'senha', 'tipo']);

        $nome = validarNome($dados['nome']);
        $email = validarEmail($dados['email']);
        $senha = validarSenha($dados['senha']);

        if ($dados['tipo'] === 'admin' || $dados['tipo'] === 'mecanico') {
            $tipo = $dados['tipo'];
        } else {
            responderJSON(false, 'Tipo de usuário inválido.', 400);
        }

        try {
            $consulta = $conexao->prepare('SELECT id FROM usuarios WHERE email = ?');
            $consulta->execute([$email]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe um usuário com este e-mail.', 409);
            }

            $senhaHash = password_hash($senha, PASSWORD_BCRYPT);

            $cadastro = $conexao->prepare(
                'INSERT INTO usuarios (nome, email, senha_hash, tipo)
                 VALUES (?, ?, ?, ?)'
            );
            $cadastro->execute([$nome, $email, $senhaHash, $tipo]);

            responderJSON(true, 'Usuário cadastrado com sucesso.', 201);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao cadastrar o usuário.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id', 'nome', 'email', 'tipo']);

        $id = validarId($dados['id'], 'ID do usuário');
        $nome = validarNome($dados['nome']);
        $email = validarEmail($dados['email']);

        if ($dados['tipo'] === 'admin' || $dados['tipo'] === 'mecanico') {
            $tipo = $dados['tipo'];
        } else {
            responderJSON(false, 'Tipo de usuário inválido.', 400);
        }

        $novaSenha = isset($dados['senha']) ? trim((string) $dados['senha']) : '';
        $senhaHash = null;
        if ($novaSenha !== '') {
            $senhaValidada = validarSenha($novaSenha);
            $senhaHash = password_hash($senhaValidada, PASSWORD_BCRYPT);
        }

        $idLogado = (int) ($_SESSION['usuario_id'] ?? $_SESSION['id'] ?? 0);
        if ($id === $idLogado && $tipo !== 'admin') {
            responderJSON(false, 'Você não pode alterar seu próprio perfil de administrador.', 400);
        }

        try {
            $checkUsuario = $conexao->prepare('SELECT id FROM usuarios WHERE id = ?');
            $checkUsuario->execute([$id]);
            if (!$checkUsuario->fetch()) {
                responderJSON(false, 'Usuário não encontrado.', 404);
            }

            $consulta = $conexao->prepare('SELECT id FROM usuarios WHERE email = ? AND id <> ?');
            $consulta->execute([$email, $id]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe outro usuário cadastrado com este e-mail.', 409);
            }

            if ($senhaHash !== null) {
                $atualizacao = $conexao->prepare(
                    'UPDATE usuarios SET nome = ?, email = ?, senha_hash = ?, tipo = ? WHERE id = ?'
                );
                $atualizacao->execute([$nome, $email, $senhaHash, $tipo, $id]);
            } else {
                $atualizacao = $conexao->prepare(
                    'UPDATE usuarios SET nome = ?, email = ?, tipo = ? WHERE id = ?'
                );
                $atualizacao->execute([$nome, $email, $tipo, $id]);
            }

            responderJSON(true, 'Usuário atualizado com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar o usuário.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id']);

        $id = validarId($dados['id'], 'ID do usuário');

        $idLogado = (int) ($_SESSION['usuario_id'] ?? $_SESSION['id'] ?? 0);
        if ($id === $idLogado) {
            responderJSON(false, 'Você não pode excluir o seu próprio usuário.', 400);
        }

        try {
            $exclusao = $conexao->prepare('DELETE FROM usuarios WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                responderJSON(false, 'Usuário não encontrado.', 404);
            }

            responderJSON(true, 'Usuário excluído com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir o usuário.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}