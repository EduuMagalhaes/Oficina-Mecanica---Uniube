<?php
require_once __DIR__ . '/functions.php';

exigirAdmin();

require __DIR__ . '/../db/conexao.php';
$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            $consulta = $conexao->prepare(
                'SELECT id, nome, codigo, fornecedor, preco_custo, preco_venda, qtd_estoque
                 FROM pecas
                 ORDER BY nome ASC'
            );
            $consulta->execute();
            $pecas = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $pecas
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao listar peças.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['nome', 'codigo', 'fornecedor', 'preco_custo', 'preco_venda', 'qtd_estoque']);
        $nome = validarNome($dados['nome']);
        $codigo = validarCodigo($dados['codigo']);
        $fornecedor = trim((string) $dados['fornecedor']);
        $preco_custo = validarNumeroNaoNegativo($dados['preco_custo'], 'Preço de custo');
        $preco_venda = validarNumeroNaoNegativo($dados['preco_venda'], 'Preço de venda');

        if (!is_numeric($dados['qtd_estoque']) || (int) $dados['qtd_estoque'] < 0 || floor((float) $dados['qtd_estoque']) != (float) $dados['qtd_estoque']) {
            responderJSON(false, 'A quantidade em estoque deve ser um número inteiro não negativo.', 400);
        }
        $qtd_estoque = (int) $dados['qtd_estoque'];

        try {
            $consulta = $conexao->prepare('SELECT id FROM pecas WHERE codigo = ?');
            $consulta->execute([$codigo]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe uma peça cadastrada com este código.', 409);
            }

            $cadastro = $conexao->prepare(
                'INSERT INTO pecas (nome, codigo, fornecedor, preco_custo, preco_venda, qtd_estoque)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $cadastro->execute([
                $nome,
                $codigo,
                $fornecedor,
                $preco_custo,
                $preco_venda,
                $qtd_estoque
            ]);

            responderJSON(true, 'Peça cadastrada com sucesso.', 201);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao cadastrar a peça.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id','nome', 'codigo', 'fornecedor', 'preco_custo', 'preco_venda', 'qtd_estoque']);
        $id = validarId($dados['id'], 'ID da peça');
        $nome = validarNome($dados['nome']);
        $codigo = validarCodigo($dados['codigo']);
        $fornecedor = trim((string) $dados['fornecedor']);
        $preco_custo = validarNumeroNaoNegativo($dados['preco_custo'], 'Preço de custo');
        $preco_venda = validarNumeroNaoNegativo($dados['preco_venda'], 'Preço de venda');

        if (!is_numeric($dados['qtd_estoque']) || (int) $dados['qtd_estoque'] < 0 || floor((float) $dados['qtd_estoque']) != (float) $dados['qtd_estoque']) {
            responderJSON(false, 'A quantidade em estoque deve ser um número inteiro não negativo.', 400);
        }
        $qtd_estoque = (int) $dados['qtd_estoque'];

        try {
            $checkPeca = $conexao->prepare('SELECT id FROM pecas WHERE id = ?');
            $checkPeca->execute([$id]);
            if (!$checkPeca->fetch()) {
                responderJSON(false, 'Peça não encontrada.', 404);
            }

            $consulta = $conexao->prepare('SELECT id FROM pecas WHERE codigo = ? AND id <> ?');
            $consulta->execute([$codigo, $id]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe outra peça cadastrada com este código.', 409);
            }

            $atualizacao = $conexao->prepare(
                'UPDATE pecas
                 SET nome = ?, codigo = ?, fornecedor = ?, preco_custo = ?, preco_venda = ?, qtd_estoque = ?
                 WHERE id = ?'
            );
            $atualizacao->execute([
                $nome,
                $codigo,
                $fornecedor,
                $preco_custo,
                $preco_venda,
                $qtd_estoque,
                $id
            ]);

            responderJSON(true, 'Peça atualizada com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar a peça.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id']);

        $id = validarId($dados['id'], 'ID da peça');

        try {
            $exclusao = $conexao->prepare('DELETE FROM pecas WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                responderJSON(false, 'Peça não encontrada.', 404);
            }

            responderJSON(true, 'Peça excluída com sucesso.', 200);
        } catch (PDOException $erro) {
            error_log($erro->getMessage());
            if ($erro->getCode() === '23000') {
                responderJSON(false, 'Não é possível excluir esta peça pois ela está vinculada a ordens de serviço.', 409);
            }
            responderJSON(false, 'Erro ao excluir a peça.', 500);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir a peça.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}