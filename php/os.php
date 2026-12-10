<?php
require_once __DIR__ . '/functions.php';

exigirLogin();

require __DIR__ . '/../db/conexao.php';
$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            if (isset($_GET['id'])) {
                $osId = validarId($_GET['id'], 'ID da OS');

                $consultaOS = $conexao->prepare(
                    'SELECT os.id, os.cliente_id, c.nome AS cliente_nome,
                            os.veiculo_id, v.placa, v.marca, v.modelo,
                            os.mecanico_id, m.nome AS mecanico_nome,
                            os.defeito, os.status, os.data_entrada
                     FROM ordens_servico os
                     INNER JOIN clientes c ON c.id = os.cliente_id
                     INNER JOIN veiculos v ON v.id = os.veiculo_id
                     INNER JOIN mecanicos m ON m.id = os.mecanico_id
                     WHERE os.id = ?'
                );
                $consultaOS->execute([$osId]);
                $os = $consultaOS->fetch();

                if (!$os) {
                    responderJSON(false, 'Ordem de serviço não encontrada.', 400);
                }

                $consultaPecas = $conexao->prepare(
                    'SELECT op.id, op.peca_id, p.nome AS peca_nome, p.codigo,
                            op.quantidade, op.valor_unitario,
                            (op.quantidade * op.valor_unitario) AS subtotal
                     FROM os_pecas op
                     INNER JOIN pecas p ON p.id = op.peca_id
                     WHERE op.os_id = ?
                     ORDER BY p.nome ASC'
                );
                $consultaPecas->execute([$osId]);
                $pecas = $consultaPecas->fetchAll();

                echo json_encode([
                    'sucesso' => true,
                    'dados' => $os,
                    'pecas' => $pecas
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $consulta = $conexao->prepare(
                'SELECT os.id, os.cliente_id, c.nome AS cliente_nome,
                        os.veiculo_id, v.placa, v.marca, v.modelo,
                        os.mecanico_id, m.nome AS mecanico_nome,
                        os.defeito, os.status, os.data_entrada,
                        COALESCE(SUM(op.quantidade * op.valor_unitario), 0) AS total_pecas
                 FROM ordens_servico os
                 INNER JOIN clientes c ON c.id = os.cliente_id
                 INNER JOIN veiculos v ON v.id = os.veiculo_id
                 INNER JOIN mecanicos m ON m.id = os.mecanico_id
                 LEFT JOIN os_pecas op ON op.os_id = os.id
                 GROUP BY os.id, os.cliente_id, c.nome,
                          os.veiculo_id, v.placa, v.marca, v.modelo,
                          os.mecanico_id, m.nome,
                          os.defeito, os.status, os.data_entrada
                 ORDER BY os.id DESC'
            );
            $consulta->execute();
            $ordens = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $ordens
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao carregar ordens de serviço.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        $acao = $dados['acao'] ?? 'abrir_os';

        if ($acao === 'adicionar_peca') {
            $os_id = validarId($dados['os_id'] ?? 0, 'ID da OS');
            $peca_id = validarId($dados['peca_id'] ?? 0, 'ID da peça');

            if (!isset($dados['quantidade']) || !is_numeric($dados['quantidade']) || (int) $dados['quantidade'] <= 0 || floor((float) $dados['quantidade']) != (float) $dados['quantidade']) {
                responderJSON(false, 'A quantidade deve ser um número inteiro maior que zero.', 400);
            }
            $quantidade = (int) $dados['quantidade'];

            try {
                $conexao->beginTransaction();

                $stmtOS = $conexao->prepare('SELECT id, status FROM ordens_servico WHERE id = ?');
                $stmtOS->execute([$os_id]);
                $os = $stmtOS->fetch();

                if (!$os) {
                    $conexao->rollBack();
                    responderJSON(false, 'Ordem de serviço não encontrada.', 400);
                }

                if ($os['status'] === 'Finalizada') {
                    $conexao->rollBack();
                    responderJSON(false, 'Não é possível adicionar peças a uma OS já finalizada.', 400);
                }

                $stmtPeca = $conexao->prepare('SELECT id, nome, preco_venda, qtd_estoque FROM pecas WHERE id = ?');
                $stmtPeca->execute([$peca_id]);
                $peca = $stmtPeca->fetch();

                if (!$peca) {
                    $conexao->rollBack();
                    responderJSON(false, 'Peça não encontrada.', 400);
                }

                if ((int) $peca['qtd_estoque'] < $quantidade) {
                    $conexao->rollBack();
                    responderJSON(false, "Estoque insuficiente para \"{$peca['nome']}\". Disponível: {$peca['qtd_estoque']}.", 400);
                }

                $stmtItem = $conexao->prepare('SELECT id, quantidade FROM os_pecas WHERE os_id = ? AND peca_id = ?');
                $stmtItem->execute([$os_id, $peca_id]);
                $itemExistente = $stmtItem->fetch();

                if ($itemExistente) {
                    $novaQtd = (int) $itemExistente['quantidade'] + $quantidade;
                    $updItem = $conexao->prepare('UPDATE os_pecas SET quantidade = ?, valor_unitario = ? WHERE id = ?');
                    $updItem->execute([$novaQtd, $peca['preco_venda'], $itemExistente['id']]);
                } else {
                    $insItem = $conexao->prepare(
                        'INSERT INTO os_pecas (os_id, peca_id, quantidade, valor_unitario)
                         VALUES (?, ?, ?, ?)'
                    );
                    $insItem->execute([$os_id, $peca_id, $quantidade, $peca['preco_venda']]);
                }

                $updEstoque = $conexao->prepare('UPDATE pecas SET qtd_estoque = qtd_estoque - ? WHERE id = ?');
                $updEstoque->execute([$quantidade, $peca_id]);

                $conexao->commit();
                responderJSON(true, 'Peça adicionada à OS com sucesso.', 201);
            } catch (Throwable $erro) {
                if ($conexao->inTransaction()) {
                    $conexao->rollBack();
                }
                error_log($erro->getMessage());
                responderJSON(false, 'Erro ao adicionar peça à OS.', 500);
            }
        }

        validarCamposTexto($dados, ['entrada', 'defeito', 'status']);

        $cliente_id = validarId($dados['cliente_id'] ?? 0, 'Cliente');
        $veiculo_id = validarId($dados['veiculo_id'] ?? 0, 'Veículo');
        $mecanico_id = validarId($dados['mecanico_id'] ?? 0, 'Mecânico');
        $entrada = validarDataNaoFutura($dados['entrada']);
        $defeito = trim((string) $dados['defeito']);
        if (mb_strlen($defeito) < 3) {
            responderJSON(false, 'Descreva o defeito relatado com pelo menos 3 caracteres.', 400);
        }
        $status = validarStatus($dados['status']);

        try {
            $checkVeiculo = $conexao->prepare('SELECT id FROM veiculos WHERE id = ? AND cliente_id = ?');
            $checkVeiculo->execute([$veiculo_id, $cliente_id]);
            if (!$checkVeiculo->fetch()) {
                responderJSON(false, 'O veículo selecionado não pertence a este cliente.', 400);
            }

            $consulta = $conexao->prepare(
                'SELECT id
                 FROM ordens_servico
                 WHERE veiculo_id = ?
                   AND status IN (?, ?, ?)'
            );
            $consulta->execute([$veiculo_id, 'Aberta', 'Em andamento', 'Aguardando peça']);

            if ($consulta->fetch()) {
                responderJSON(false, 'O veículo selecionado já possui uma ordem de serviço aberta.', 409);
            }

            $cadastro = $conexao->prepare(
                'INSERT INTO ordens_servico (cliente_id, veiculo_id, mecanico_id, defeito, status, data_entrada)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $cadastro->execute([
                $cliente_id,
                $veiculo_id,
                $mecanico_id,
                $defeito,
                $status,
                $entrada
            ]);

            $novoId = (int) $conexao->lastInsertId();

            echo json_encode([
                'sucesso' => true,
                'mensagem' => 'Ordem de serviço aberta com sucesso! Agora você já pode vincular peças se necessário.',
                'id' => $novoId
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao abrir a ordem de serviço.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['entrada', 'defeito', 'status']);

        $id = validarId($dados['id'] ?? 0, 'ID da OS');
        $cliente_id = validarId($dados['cliente_id'] ?? 0, 'Cliente');
        $veiculo_id = validarId($dados['veiculo_id'] ?? 0, 'Veículo');
        $mecanico_id = validarId($dados['mecanico_id'] ?? 0, 'Mecânico');
        $entrada = validarDataNaoFutura($dados['entrada']);
        $defeito = trim((string) $dados['defeito']);
        if (mb_strlen($defeito) < 3) {
            responderJSON(false, 'Descreva o defeito relatado com pelo menos 3 caracteres.', 400);
        }
        $status = validarStatus($dados['status']);

        try {
            $checkOS = $conexao->prepare('SELECT id FROM ordens_servico WHERE id = ?');
            $checkOS->execute([$id]);
            if (!$checkOS->fetch()) {
                responderJSON(false, 'Ordem de serviço não encontrada.', 400);
            }

            $checkVeiculo = $conexao->prepare('SELECT id FROM veiculos WHERE id = ? AND cliente_id = ?');
            $checkVeiculo->execute([$veiculo_id, $cliente_id]);
            if (!$checkVeiculo->fetch()) {
                responderJSON(false, 'O veículo selecionado não pertence a este cliente.', 400);
            }

            if ($status !== 'Finalizada') {
                $consulta = $conexao->prepare(
                    'SELECT id
                     FROM ordens_servico
                     WHERE veiculo_id = ?
                       AND id <> ?
                       AND status IN (?, ?, ?)'
                );
                $consulta->execute([$veiculo_id, $id, 'Aberta', 'Em andamento', 'Aguardando peça']);
                if ($consulta->fetch()) {
                    responderJSON(false, 'Este veículo já possui outra ordem de serviço em aberto.', 409);
                }
            }

            $atualizacao = $conexao->prepare(
                'UPDATE ordens_servico
                 SET cliente_id = ?, veiculo_id = ?, mecanico_id = ?, defeito = ?, status = ?, data_entrada = ?
                 WHERE id = ?'
            );
            $atualizacao->execute([
                $cliente_id,
                $veiculo_id,
                $mecanico_id,
                $defeito,
                $status,
                $entrada,
                $id
            ]);

            responderJSON(true, 'Ordem de serviço atualizada com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar a ordem de serviço.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        $acao = $dados['acao'] ?? 'excluir_os';

        if ($acao === 'remover_peca') {
            $item_id = validarId($dados['item_id'] ?? 0, 'ID do item');

            try {
                $conexao->beginTransaction();

                $stmtItem = $conexao->prepare(
                    'SELECT op.id, op.peca_id, op.quantidade, os.status
                     FROM os_pecas op
                     INNER JOIN ordens_servico os ON os.id = op.os_id
                     WHERE op.id = ?'
                );
                $stmtItem->execute([$item_id]);
                $item = $stmtItem->fetch();

                if (!$item) {
                    $conexao->rollBack();
                    responderJSON(false, 'Item não encontrado na OS.', 400);
                }

                if ($item['status'] === 'Finalizada') {
                    $conexao->rollBack();
                    responderJSON(false, 'Não é possível remover peças de uma OS finalizada.', 400);
                }

                $delItem = $conexao->prepare('DELETE FROM os_pecas WHERE id = ?');
                $delItem->execute([$item_id]);

                $updEstoque = $conexao->prepare('UPDATE pecas SET qtd_estoque = qtd_estoque + ? WHERE id = ?');
                $updEstoque->execute([(int) $item['quantidade'], (int) $item['peca_id']]);

                $conexao->commit();
                responderJSON(true, 'Peça removida e devolvida ao estoque.', 200);
            } catch (Throwable $erro) {
                if ($conexao->inTransaction()) {
                    $conexao->rollBack();
                }
                error_log($erro->getMessage());
                responderJSON(false, 'Erro ao remover peça da OS.', 500);
            }
        }

        $id = validarId($dados['id'] ?? 0, 'ID da OS');

        try {
            $conexao->beginTransaction();

            $stmtItens = $conexao->prepare('SELECT peca_id, quantidade FROM os_pecas WHERE os_id = ?');
            $stmtItens->execute([$id]);
            $itens = $stmtItens->fetchAll();

            $updEstoque = $conexao->prepare('UPDATE pecas SET qtd_estoque = qtd_estoque + ? WHERE id = ?');
            foreach ($itens as $item) {
                $updEstoque->execute([(int) $item['quantidade'], (int) $item['peca_id']]);
            }

            $delItens = $conexao->prepare('DELETE FROM os_pecas WHERE os_id = ?');
            $delItens->execute([$id]);

            $exclusao = $conexao->prepare('DELETE FROM ordens_servico WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                $conexao->rollBack();
                responderJSON(false, 'Ordem de serviço não encontrada.', 400);
            }

            $conexao->commit();
            responderJSON(true, 'Ordem de serviço excluída com sucesso.', 200);
        } catch (Throwable $erro) {
            if ($conexao->inTransaction()) {
                $conexao->rollBack();
            }
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir a ordem de serviço.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}