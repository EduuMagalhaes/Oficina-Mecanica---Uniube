<?php
require_once __DIR__ . '/functions.php';

exigirLogin();

require __DIR__ . '/../db/conexao.php';
$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            $consulta = $conexao->prepare(
                'SELECT v.id, v.placa, v.marca, v.modelo, v.ano, v.quilometragem, v.cliente_id, c.nome AS cliente_nome
                 FROM veiculos v
                 INNER JOIN clientes c ON v.cliente_id = c.id
                 ORDER BY v.id DESC'
            );
            $consulta->execute();
            $veiculos = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $veiculos
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao carregar os veículos.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['placa', 'marca', 'modelo', 'ano', 'quilometragem', 'cliente_id']);

        $placa = validarPlaca($dados['placa']);
        $marca = validarMarcaModelo($dados['marca']);
        $modelo = validarMarcaModelo($dados['modelo']);
        $ano = validarAnoVeiculo($dados['ano']);
        $quilometragem = validarQuilometragem($dados['quilometragem']);
        $clienteId = validarId($dados['cliente_id'], 'ID do cliente');

        try {
            $checkCliente = $conexao->prepare('SELECT id FROM clientes WHERE id = ?');
            $checkCliente->execute([$clienteId]);
            if (!$checkCliente->fetch()) {
                responderJSON(false, 'Cliente selecionado não encontrado.', 404);
            }

            $consulta = $conexao->prepare('SELECT id FROM veiculos WHERE placa = ?');
            $consulta->execute([$placa]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe um veículo cadastrado com esta placa.', 409);
            }

            $cadastro = $conexao->prepare(
                'INSERT INTO veiculos (placa, marca, modelo, ano, quilometragem, cliente_id)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $cadastro->execute([$placa, $marca, $modelo, $ano, $quilometragem, $clienteId]);

            responderJSON(true, 'Veículo cadastrado com sucesso.', 201);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao cadastrar o veículo.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id', 'placa', 'marca', 'modelo', 'ano', 'quilometragem', 'cliente_id']);

        $id = validarId($dados['id'], 'ID do veículo');
        $placa = validarPlaca($dados['placa']);
        $marca = validarMarcaModelo($dados['marca']);
        $modelo = validarMarcaModelo($dados['modelo']);
        $ano = validarAnoVeiculo($dados['ano']);
        $quilometragem = validarQuilometragem($dados['quilometragem']);
        $clienteId = validarId($dados['cliente_id'], 'ID do cliente');

        try {
            $checkVeiculo = $conexao->prepare('SELECT id FROM veiculos WHERE id = ?');
            $checkVeiculo->execute([$id]);
            if (!$checkVeiculo->fetch()) {
                responderJSON(false, 'Veículo não encontrado.', 404);
            }

            $checkCliente = $conexao->prepare('SELECT id FROM clientes WHERE id = ?');
            $checkCliente->execute([$clienteId]);
            if (!$checkCliente->fetch()) {
                responderJSON(false, 'Cliente selecionado não encontrado.', 404);
            }

            $consulta = $conexao->prepare('SELECT id FROM veiculos WHERE placa = ? AND id <> ?');
            $consulta->execute([$placa, $id]);
            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe outro veículo cadastrado com esta placa.', 409);
            }

            $atualizacao = $conexao->prepare(
                'UPDATE veiculos
                 SET placa = ?, marca = ?, modelo = ?, ano = ?, quilometragem = ?, cliente_id = ?
                 WHERE id = ?'
            );
            $atualizacao->execute([$placa, $marca, $modelo, $ano, $quilometragem, $clienteId, $id]);

            responderJSON(true, 'Veículo atualizado com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar o veículo.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id']);

        $id = validarId($dados['id'], 'ID do veículo');

        try {
            $exclusao = $conexao->prepare('DELETE FROM veiculos WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                responderJSON(false, 'Veículo não encontrado.', 404);
            }

            responderJSON(true, 'Veículo excluído com sucesso.', 200);
        } catch (PDOException $erro) {
            error_log($erro->getMessage());
            if ($erro->getCode() === '23000') {
                responderJSON(false, 'Não é possível excluir este veículo pois ele possui ordens de serviço vinculadas.', 409);
            }
            responderJSON(false, 'Erro ao excluir o veículo.', 500);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir o veículo.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}