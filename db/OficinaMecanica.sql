CREATE DATABASE OficinaMecanica;
GO

USE OficinaMecanica;
GO

-- USUÁRIOS
CREATE TABLE usuarios (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(150) NOT NULL,
    email NVARCHAR(254) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    tipo VARCHAR(20) NOT NULL
);
GO

-- CLIENTES
CREATE TABLE clientes (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(150) NOT NULL,
    cpf VARCHAR(11) NOT NULL UNIQUE,
    telefone VARCHAR(20) NOT NULL,
    email NVARCHAR(254) NULL,
    endereco NVARCHAR(300) NOT NULL
);
GO

-- VEÍCULOS
CREATE TABLE veiculos (
    id INT IDENTITY(1,1) PRIMARY KEY,
    placa VARCHAR(7) NOT NULL UNIQUE,
    marca NVARCHAR(80) NOT NULL,
    modelo NVARCHAR(100) NOT NULL,
    ano SMALLINT NOT NULL,
    quilometragem INT NOT NULL,
    cliente_id INT NOT NULL,

    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);
GO

-- MECÂNICOS
CREATE TABLE mecanicos (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(150) NOT NULL,
    especialidade NVARCHAR(100) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    data_admissao DATE NOT NULL,
    valor_hora DECIMAL(10,2) NOT NULL
);
GO

-- PEÇAS
CREATE TABLE pecas (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nome NVARCHAR(150) NOT NULL,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    fornecedor NVARCHAR(150) NOT NULL,
    preco_custo DECIMAL(12,2) NOT NULL,
    preco_venda DECIMAL(12,2) NOT NULL,
    qtd_estoque INT NOT NULL
);
GO

-- ORDENS DE SERVIÇO
CREATE TABLE ordens_servico (
    id INT IDENTITY(1,1) PRIMARY KEY,
    cliente_id INT NOT NULL,
    veiculo_id INT NOT NULL,
    mecanico_id INT NOT NULL,
    defeito NVARCHAR(500) NOT NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'Aberta',
    data_entrada DATETIME NOT NULL,
    data_abertura DATETIME NOT NULL DEFAULT GETDATE(),

    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (veiculo_id) REFERENCES veiculos(id),
    FOREIGN KEY (mecanico_id) REFERENCES mecanicos(id)
);
GO

CREATE TABLE historico (
 id INT IDENTITY(1,1) PRIMARY KEY,
 acao NVARCHAR(100) NOT NULL,
 usuario NVARCHAR(100) NOT NULL,
 sucesso BIT NOT NULL,
 data DATETIME NOT NULL DEFAULT GETDATE()
);

CREATE TABLE os_pecas (
    id INT IDENTITY(1,1) PRIMARY KEY,
    os_id INT NOT NULL,
    peca_id INT NOT NULL,
    quantidade INT NOT NULL CHECK (quantidade > 0),
    valor_unitario DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_os_pecas_os FOREIGN KEY (os_id) REFERENCES ordens_servico(id) ON DELETE CASCADE,
    CONSTRAINT fk_os_pecas_peca FOREIGN KEY (peca_id) REFERENCES pecas(id),
    CONSTRAINT uq_os_peca UNIQUE (os_id, peca_id)
);
GO