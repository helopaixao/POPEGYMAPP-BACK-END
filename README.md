# PopeGym - Backend

Servidor backend da aplicação PopeGym desenvolvido em Node.js com Express e MySQL.

## Pré-requisitos

Antes de começar, certifica-te de que tens instalado no teu computador:
* **Node.js** (versão 18 ou superior recomendada)
* **MySQL Server** (ou um ambiente como XAMPP / WampServer)

---

## Passo a Passo para Executar o Projeto

### 1. Instalar o Node.js
* Acede ao site oficial do Node.js: [nodejs.org](https://nodejs.org/)
* Descarrega a versão **LTS** (recomendada para a maioria dos utilizadores).
* Executa o instalador e segue os passos no ecrã (certifica-te de que a opção para adicionar o Node ao PATH do sistema está selecionada).
* Para confirmar a instalação, abre o teu terminal (ou Prompt de Comando) e executa:
  ```bash
  node -v
  npm -v

```

### 2. Clonar o Repositório e Instalar Dependências

* Abre o terminal na pasta onde desejas guardar o projeto e clona o repositório:
```bash
git clone [https://github.com/helopaixao/POPEGYMAPP-BACK-END.git](https://github.com/helopaixao/POPEGYMAPP-BACK-END.git)
cd POPEGYMAPP-BACK-END

```


* Instala todas as dependências do projeto executando:
```bash
npm install

```



### 3. Configurar a Base de Dados (MySQL)

* Abre o teu gestor de banco de dados (phpMyAdmin ou MySQL Workbench).
* Cria um novo banco de dados (schema).
* Executa o script SQL fornecido no projeto para criar todas as tabelas necessárias (`unidades`, `planos`, `usuarios`, `matriculas`, `aulas`, `aluno_aulas`, `treinos`, `treino_exercicios`, `evolucao`).

### 4. Configurar as Variáveis de Ambiente

* Na raiz da pasta do projeto backend, cria um ficheiro chamado `.env`.
* Configura as credenciais de ligação ao teu banco de dados no seguinte formato:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tua_senha_aqui
DB_NAME=nome_do_banco
PORT=3000

```



### 5. Iniciar o Servidor

* Com tudo configurado, inicia o servidor executando:
```bash
node server.js

```


* O servidor estará ativo e pronto a responder aos pedidos do aplicativo Android na porta 3000.

```

---

Podes copiar este texto diretamente, colar dentro do teu ficheiro `README.md` no repositório do backend e fazer o `git push` para o GitHub!

```
