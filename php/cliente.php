<?php
require_once __DIR__ . '/functions.php';

exigirLogin();

require __DIR__ . '/../db/conexao.php';
$metodo = $_SERVER['REQUEST_METHOD'];

switch ($metodo) {
    case 'GET':
        try {
            $consulta = $conexao->prepare(
                'SELECT id, nome, cpf, telefone, email, endereco FROM clientes ORDER BY nome ASC'
            );
            $consulta->execute();
            $clientes = $consulta->fetchAll();

            echo json_encode([
                'sucesso' => true,
                'dados' => $clientes
            ], JSON_UNESCAPED_UNICODE);
            exit;
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao listar clientes.', 500);
        }
        break;

    case 'POST':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['nome', 'cpf', 'telefone', 'email', 'endereco']);

        $nome = validarNome($dados['nome']);
        $cpf = validarCPF($dados['cpf']);
        $telefone = validarTelefone($dados['telefone']);
        $email = validarEmail($dados['email']);
        $endereco = trim($dados['endereco']);

        try {
            $consulta = $conexao->prepare('SELECT id FROM clientes WHERE cpf = ?');
            $consulta->execute([$cpf]);

            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe um cliente cadastrado com este CPF.', 409);
            }

            $cadastro = $conexao->prepare(
                'INSERT INTO clientes (nome, cpf, telefone, email, endereco) VALUES (?, ?, ?, ?, ?)'
            );
            $cadastro->execute([$nome, $cpf, $telefone, $email, $endereco]);

            responderJSON(true, 'Cliente cadastrado com sucesso.', 201);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao cadastrar o cliente.', 500);
        }
        break;

    case 'PUT':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id', 'nome', 'cpf', 'telefone', 'email', 'endereco']);

        $id = validarId($dados['id'], 'ID do cliente');
        $nome = validarNome($dados['nome']);
        $cpf = validarCPF($dados['cpf']);
        $telefone = validarTelefone($dados['telefone']);
        $email = validarEmail($dados['email']);
        $endereco = trim($dados['endereco']);

        try {
            $consulta = $conexao->prepare('SELECT id FROM clientes WHERE cpf = ? AND id <> ?');
            $consulta->execute([$cpf, $id]);

            if ($consulta->fetch()) {
                responderJSON(false, 'Já existe outro cliente cadastrado com este CPF.', 409);
            }

            $atualizacao = $conexao->prepare(
                'UPDATE clientes SET nome = ?, cpf = ?, telefone = ?, email = ?, endereco = ? WHERE id = ?'
            );
            $atualizacao->execute([$nome, $cpf, $telefone, $email, $endereco, $id]);

            if ($atualizacao->rowCount() === 0) {
                $existe = $conexao->prepare('SELECT id FROM clientes WHERE id = ?');
                $existe->execute([$id]);
                if (!$existe->fetch()) {
                    responderJSON(false, 'Cliente não encontrado.', 404);
                }
            }

            responderJSON(true, 'Cliente atualizado com sucesso.', 200);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao atualizar o cliente.', 500);
        }
        break;

    case 'DELETE':
        $dados = lerJSONRequisicao();
        validarCamposTexto($dados, ['id']);

        $id = validarId($dados['id'], 'ID do cliente');

        try {
            $exclusao = $conexao->prepare('DELETE FROM clientes WHERE id = ?');
            $exclusao->execute([$id]);

            if ($exclusao->rowCount() === 0) {
                responderJSON(false, 'Cliente não encontrado.', 404);
            }

            responderJSON(true, 'Cliente excluído com sucesso.', 200);
        } catch (PDOException $erro) {
            error_log($erro->getMessage());
            if ($erro->getCode() === '23000') {
                responderJSON(false, 'Não é possível excluir: este cliente possui veículos ou ordens de serviço vinculadas.', 409);
            }
            responderJSON(false, 'Erro ao excluir o cliente.', 500);
        } catch (Throwable $erro) {
            error_log($erro->getMessage());
            responderJSON(false, 'Erro ao excluir o cliente.', 500);
        }
        break;

    default:
        responderJSON(false, 'Método HTTP não permitido.', 405);
        break;
}

?>