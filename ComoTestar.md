# Tutorial Completo: Configuração e Execução do PopeGym (Backend e Base de Dados)

Este tutorial serve para guiar passo a passo a instalação de todas as ferramentas necessárias para colocar o servidor e o banco de dados do PopeGym a funcionar num novo computador.

---

## Parte 1: Instalação das Ferramentas Necessárias

Antes de tudo, certifica-te de que tens os seguintes softwares instalados no computador:

1. **Node.js**
* Acede a [nodejs.org](https://nodejs.org/) e descarrega a versão **LTS** (recomendada).
* Executa o instalador e avança em todos os passos (mantém a opção de adicionar ao PATH selecionada).
* Para confirmar que instalou corretamente, abre o terminal (ou Prompt de Comando) e digita:



```bash
node -v
npm -v

```

2. **MySQL Server / XAMPP**
* Podes instalar o MySQL Server oficial ou o XAMPP (que já traz o MySQL e o phpMyAdmin embutidos). Certifica-te de que o serviço do MySQL está ligado/ativo.



---

## Parte 2: Configuração da Base de Dados MySQL

Vamos criar a estrutura de tabelas que o sistema utiliza. Podes fazê-lo através do phpMyAdmin ou de qualquer cliente MySQL:

1. Abre o **phpMyAdmin** (`http://localhost/phpmyadmin/`) ou o teu gestor de preferência.
2. Cria uma nova base de dados com o nome `popegym`.
3. Seleciona a base de dados criada, vai à aba **SQL** e executa o seguinte script completo para gerar todas as tabelas necessárias:

```sql
-- 1. Unidades da Academia
CREATE TABLE IF NOT EXISTS unidades (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    endereco VARCHAR(255) NOT NULL,
    ativa TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2. Planos
CREATE TABLE IF NOT EXISTS planos (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT DEFAULT NULL,
    valor DECIMAL(10,2) NOT NULL,
    duracao_meses INT(11) NOT NULL,
    acesso_todas_unidades TINYINT(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 3. Usuarios / Alunos
CREATE TABLE IF NOT EXISTS usuarios (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    unidade_id INT(11) DEFAULT NULL,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    cpf VARCHAR(20) DEFAULT NULL,
    perfil VARCHAR(50) DEFAULT 'ALUNO',
    data_cadastro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    codigo_recuperacao VARCHAR(10) DEFAULT NULL,
    codigo_expiracao DATETIME DEFAULT NULL,
    tipo VARCHAR(50) DEFAULT 'aluno',
    plano_id INT(11) DEFAULT NULL,
    data_vencimento DATE DEFAULT NULL,
    KEY (unidade_id),
    KEY (email),
    KEY (cpf)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 4. Matriculas
CREATE TABLE IF NOT EXISTS matriculas (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    aluno_id INT(11) NOT NULL,
    plano_id INT(11) NOT NULL,
    data_inicio DATE NOT NULL,
    data_vencimento DATE NOT NULL,
    status ENUM('ATIVO', 'INADIMPLENTE', 'CANCELADO') DEFAULT 'ATIVO',
    KEY (aluno_id),
    KEY (plano_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 5. Aulas Coletivas
CREATE TABLE IF NOT EXISTS aulas (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    instrutor VARCHAR(100) NOT NULL,
    horario VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 6. Aluno Inscrito em Aulas
CREATE TABLE IF NOT EXISTS aluno_aulas (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    aluno_id INT(11) NOT NULL,
    aula_id INT(11) NOT NULL,
    data_inscricao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    KEY (aluno_id),
    KEY (aula_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 7. Treinos
CREATE TABLE IF NOT EXISTS treinos (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    aluno_id INT(11) NOT NULL,
    instrutor_id INT(11) NOT NULL,
    nome_ficha VARCHAR(100) NOT NULL,
    objetivo VARCHAR(150) DEFAULT NULL,
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    KEY (aluno_id),
    KEY (instrutor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 8. Exercicios do Treino
CREATE TABLE IF NOT EXISTS treino_exercicios (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    treino_id INT(11) NOT NULL,
    nome_exercicio VARCHAR(100) NOT NULL,
    series INT(11) NOT NULL,
    repeticoes VARCHAR(50) NOT NULL,
    carga_kg DECIMAL(5,2) DEFAULT NULL,
    observacoes TEXT DEFAULT NULL,
    KEY (treino_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 9. Evolucao Fisica
CREATE TABLE IF NOT EXISTS evolucao (
    id INT(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
    alunoId INT(11) NOT NULL,
    peso DECIMAL(5,2) NOT NULL,
    percentualGordura DECIMAL(5,2) NOT NULL,
    data DATE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

```

---

## Parte 3: Obtenção e Configuração do Servidor Backend

1. **Clonar o Repositório:**
Abre o terminal no computador e descarrega o código do backend a partir do GitHub:
```bash
git clone https://github.com/helopaixao/POPEGYMAPP-BACK-END.git
cd POPEGYMAPP-BACK-END

```


2. **Instalar Dependências:**
Ainda no terminal dentro da pasta do projeto, executa o comando para instalar as bibliotecas necessárias do Node.js:
```bash
npm install

```


3. **Criar o Ficheiro de Configuração (.env):**
Na raiz da pasta do projeto backend, cria um ficheiro de texto chamado exato `.env` e preenche com os dados de acesso ao teu MySQL:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tua_senha_do_mysql
DB_NAME=popegym
PORT=3000

```


4. **Iniciar o Servidor:**
Com tudo configurado, inicia o servidor executando:
```bash
node server.js

```


O servidor ficará online na porta `3000`, pronto a receber as requisições vindas do aplicativo Android!
