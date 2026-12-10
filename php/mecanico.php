<?php
require_once __DIR__ . '/functions.php';

exigirAdmin();

require __DIR__ . '/../db/conexao.php';
$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            $consulta = $conexao->prepare(
                'SELECT id, nome, especialidade, telefone, data_admissao, valor_hora
                 FROM mecanicos
                 ORDER BY nome ASC'
            );
            $consulta->execute();
            $mecanicos = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $mecanicos
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao listar mecânicos.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['nome', 'especialidade', 'telefone', 'data_admissao', 'valor_hora']);

        $nome = validarNome($dados['nome']);
        $especialidade = trim((string) $dados['especialidade']);
        if (mb_strlen($especialidade) < 2 || mb_strlen($especialidade) > 100) {
            responderJSON(false, 'A especialidade deve ter entre 2 e 100 caracteres.', 400);
        }
        $telefone = validarTelefone($dados['telefone']);
        $data_admissao = validarDataNaoFutura($dados['data_admissao']);
        $valor_hora = validarNumeroNaoNegativo($dados['valor_hora'], 'Valor da hora');

        try {
            $consulta = $conexao->prepare('SELECT id FROM mecanicos WHERE nome = ?');
            $consulta->execute([$nome]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe um mecânico cadastrado com este nome.', 409);
            }

            $cadastro = $conexao->prepare(
                'INSERT INTO mecanicos (nome, especialidade, telefone, data_admissao, valor_hora)
                 VALUES (?, ?, ?, ?, ?)'
            );
            $cadastro->execute([
                $nome,
                $especialidade,
                $telefone,
                $data_admissao,
                $valor_hora
            ]);

            responderJSON(true, 'Mecânico cadastrado com sucesso.', 201);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao cadastrar o mecânico.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id', 'nome', 'especialidade', 'telefone', 'data_admissao', 'valor_hora']);

        $id = validarId($dados['id'], 'ID do mecânico');
        $nome = validarNome($dados['nome']);
        $especialidade = trim((string) $dados['especialidade']);
        if (mb_strlen($especialidade) < 2 || mb_strlen($especialidade) > 100) {
            responderJSON(false, 'A especialidade deve ter entre 2 e 100 caracteres.', 400);
        }
        $telefone = validarTelefone($dados['telefone']);
        $data_admissao = validarDataNaoFutura($dados['data_admissao']);
        $valor_hora = validarNumeroNaoNegativo($dados['valor_hora'], 'Valor da hora');

        try {
            $checkMecanico = $conexao->prepare('SELECT id FROM mecanicos WHERE id = ?');
            $checkMecanico->execute([$id]);
            if (!$checkMecanico->fetch()) {
                responderJSON(false, 'Mecânico não encontrado.', 404);
            }

            $consulta = $conexao->prepare('SELECT id FROM mecanicos WHERE nome = ? AND id <> ?');
            $consulta->execute([$nome, $id]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe outro mecânico cadastrado com este nome.', 409);
            }

            $atualizacao = $conexao->prepare(
                'UPDATE mecanicos
                 SET nome = ?, especialidade = ?, telefone = ?, data_admissao = ?, valor_hora = ?
                 WHERE id = ?'
            );
            $atualizacao->execute([
                $nome,
                $especialidade,
                $telefone,
                $data_admissao,
                $valor_hora,
                $id
            ]);

            responderJSON(true, 'Mecânico atualizado com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar o mecânico.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id']);

        $id = validarId($dados['id'], 'ID do mecânico');

        try {
            $exclusao = $conexao->prepare('DELETE FROM mecanicos WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                responderJSON(false, 'Mecânico não encontrado.', 404);
            }

            responderJSON(true, 'Mecânico excluído com sucesso.', 200);
        } catch (PDOException $erro) {
            error_log($erro->getMessage());
            if ($erro->getCode() === '23000') {
                responderJSON(false, 'Não é possível excluir este mecânico pois existem ordens de serviço vinculadas a ele.', 409);
            }
            responderJSON(false, 'Erro ao excluir o mecânico.', 500);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir o mecânico.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}