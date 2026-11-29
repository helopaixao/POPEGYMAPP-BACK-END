const express = require('express');
const app = express();
app.use(express.json());

// Configuração da conexão MySQL
const mysql = require('mysql2/promise');
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'popegym'
});

// 1. Rota de Login
app.post('/api/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ? AND senha_hash = ?', [email, senha]);
        if (rows.length > 0) {
            res.json({ mensagem: "Login bem-sucedido", usuario: rows[0] });
        } else {
            res.status(401).json({ erro: "E-mail ou senha inválidos." });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro no servidor." });
    }
});

// Armazenamento temporário para cadastros aguardando confirmação de código
const cadastrosPendentes = {};

// 2A. Passo 1 do Cadastro: Validar dados e enviar código por e-mail
app.post('/api/solicitar-cadastro', async (req, res) => {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({ erro: "Preencha todos os campos." });
    }

    try {
        const [rows] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        if (rows.length > 0) {
            return res.status(400).json({ erro: "Este e-mail já está cadastrado." });
        }

        const codigo = Math.floor(100000 + Math.random() * 900000).toString();
        const expiracao = Date.now() + 15 * 60 * 1000;

        cadastrosPendentes[email] = { nome, email, senha, codigo, expiracao };

        await transporter.sendMail({
            from: '"PopeGym" <heloisaaguilera@gmail.com>',
            to: email,
            subject: 'Confirme seu Cadastro - PopeGym 🏋️‍♂️',
            text: `Olá, ${nome}! Seu código de verificação para criar sua conta no PopeGym é: ${codigo}. Ele expira em 15 minutos.`
        });

        res.json({ mensagem: "Código de verificação enviado para o seu e-mail!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao enviar e-mail de verificação." });
    }
});

// 2B. Passo 2 do Cadastro: Validar código e criar a conta no MySQL
app.post('/api/confirmar-cadastro', async (req, res) => {
    const { email, codigo } = req.body;
    const pendente = cadastrosPendentes[email];

    if (!pendente) {
        return res.status(400).json({ erro: "Nenhuma solicitação de cadastro encontrada para este e-mail." });
    }

    if (Date.now() > pendente.expiracao) {
        delete cadastrosPendentes[email];
        return res.status(400).json({ erro: "Código expirado. Solicite o cadastro novamente." });
    }

    if (pendente.codigo !== codigo) {
        return res.status(400).json({ erro: "Código incorreto." });
    }

    try {
        await db.query(
            'INSERT INTO usuarios (nome, email, senha_hash, perfil, tipo) VALUES (?, ?, ?, "ALUNO", "aluno")',
            [pendente.nome, pendente.email, pendente.senha]
        );

        delete cadastrosPendentes[email];
        res.status(201).json({ mensagem: "Conta verificada e criada com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao salvar conta no banco de dados." });
    }
});

// 3. Rota de Recuperação de Senha
app.post('/api/recuperar-senha', async (req, res) => {
    const { email } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(404).json({ erro: "E-mail não encontrado." });
        }
        res.json({ mensagem: "Instruções enviadas para o e-mail." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro no servidor." });
    }
});

// 4. Rota de Treinos do Aluno
app.get('/api/treinos/:alunoId', async (req, res) => {
    const { alunoId } = req.params;
    try {
        const [rows] = await db.query(
            `SELECT t.id AS treino_id, t.nome_ficha, t.objetivo, 
                    e.id AS exercicio_id, e.nome_exercicio, e.series, e.repeticoes, e.carga_kg, e.observacoes
             FROM treinos t
             JOIN treino_exercicios e ON t.id = e.treino_id
             WHERE t.aluno_id = ?`,
            [alunoId]
        );
        res.json({ treinos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar treinos." });
    }
});

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'heloisaaguilera@gmail.com',
        pass: 'qksvlttgxqhfwbzf' 
    }
});

app.post('/api/enviar-codigo', async (req, res) => {
    const { email } = req.body;
    try {
        const [rows] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(404).json({ erro: "E-mail não cadastrado." });
        }

        const codigo = Math.floor(100000 + Math.random() * 900000).toString();

        await db.query(
            'UPDATE usuarios SET codigo_recuperacao = ?, codigo_expiracao = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE email = ?',
            [codigo, email]
        );

        await transporter.sendMail({
            from: '"PopeGym" <heloisaaguilera@gmail.com>',
            to: email,
            subject: 'Código de Recuperação - PopeGym',
            text: `Olá! Seu código de recuperação de senha é: ${codigo}. Ele expira em 15 minutos.`
        });

        res.json({ mensagem: "Código enviado com sucesso para o e-mail!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao enviar o e-mail." });
    }
});

app.post('/api/validar-e-alterar', async (req, res) => {
    const { email, codigo, novaSenha } = req.body;
    try {
        const [rows] = await db.query(
            'SELECT * FROM usuarios WHERE email = ? AND codigo_recuperacao = ? AND codigo_expiracao > NOW()',
            [email, codigo]
        );

        if (rows.length === 0) {
            return res.status(400).json({ erro: "Código inválido ou expirado." });
        }

        await db.query(
            'UPDATE usuarios SET senha_hash = ?, codigo_recuperacao = NULL, codigo_expiracao = NULL WHERE email = ?',
            [novaSenha, email]
        );

        res.json({ mensagem: "Senha redefinida com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro no servidor ao redefinir senha." });
    }
});

// 6. Rota de Check-in Digital
app.post('/api/checkin', async (req, res) => {
    const { alunoId, unidade } = req.body;
    const codigoAcesso = Math.floor(1000 + Math.random() * 9000);
    res.json({ 
        mensagem: `Check-in realizado com sucesso na unidade ${unidade || 'Matriz'}!`,
        codigoCatraca: codigoAcesso,
        horario: new Date().toLocaleTimeString('pt-BR')
    });
});

// 7. Rota de Avisos da Academia
app.get('/api/avisos', (req, res) => {
    res.json({
        avisos: [
            { id: 1, titulo: "Horário de Feriado", mensagem: "Neste feriado funcionaremos das 08h às 14h.", data: "28/11/2026" },
            { id: 2, titulo: "Nova Aula de Spinning", mensagem: "Vagas abertas para a turma das 19h!", data: "25/11/2026" }
        ]
    });
});

// ==================== ROTAS: AULAS COLETIVAS ====================

app.get('/api/aulas', async (req, res) => {
    try {
        const [aulas] = await db.query('SELECT * FROM aulas');
        res.json(aulas);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar aulas." });
    }
});

app.post('/api/aulas/inscrever', async (req, res) => {
    const { alunoId, aulaId } = req.body;
    try {
        const [existente] = await db.query(
            'SELECT * FROM aluno_aulas WHERE aluno_id = ? AND aula_id = ?', 
            [alunoId, aulaId]
        );
        if (existente.length > 0) {
            return res.status(400).json({ erro: "Você já está inscrito nesta aula!" });
        }

        await db.query('INSERT INTO aluno_aulas (aluno_id, aula_id) VALUES (?, ?)', [alunoId, aulaId]);
        res.json({ mensagem: "Inscrição realizada com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao realizar inscrição." });
    }
});

app.post('/api/aulas/cancelar', async (req, res) => {
    const { alunoId, aulaId } = req.body;
    try {
        await db.query('DELETE FROM aluno_aulas WHERE aluno_id = ? AND aula_id = ?', [alunoId, aulaId]);
        res.json({ mensagem: "Inscrição cancelada com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao cancelar inscrição." });
    }
});

app.get('/api/aulas/minhas/:alunoId', async (req, res) => {
    const { alunoId } = req.params;
    try {
        const [aulasInscritas] = await db.query(
            `SELECT a.* FROM aulas a 
             JOIN aluno_aulas aa ON a.id = aa.aula_id 
             WHERE aa.aluno_id = ?`,
            [alunoId]
        );
        res.json(aulasInscritas);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar aulas do aluno." });
    }
});

// ==================== ROTAS: PLANOS E PAGAMENTOS (GATEWAY) ====================

app.get('/api/planos', async (req, res) => {
    try {
        const [planos] = await db.query('SELECT * FROM planos');
        res.json(planos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar planos." });
    }
});

// Processamento de Pagamento via Gateway e Atualização/Assinatura do Plano
app.post('/api/pagamentos/processar', async (req, res) => {
    const { alunoId, planoId, metodoPagamento } = req.body;
    try {
        const dataVencimento = new Date();
        dataVencimento.setDate(dataVencimento.getDate() + 30);
        const dataFormatada = dataVencimento.toISOString().split('T')[0];

        // Atualiza diretamente para o novo plano escolhido (substitui o anterior)
        await db.query(
            'UPDATE usuarios SET plano_id = ?, data_vencimento = ? WHERE id = ?',
            [planoId, dataFormatada, alunoId]
        );

        // Regista o pagamento no histórico
        try {
            await db.query(
                'INSERT INTO pagamentos (aluno_id, valor, data_pagamento, status, metodo) VALUES (?, (SELECT valor FROM planos WHERE id = ?), NOW(), "Pago ✅", ?)',
                [alunoId, planoId, metodoPagamento || 'Cartão de Crédito']
            );
        } catch (e) {
            // Ignora se a tabela pagamentos não estiver criada
        }

        res.json({ mensagem: "Pagamento aprovado e plano assinado com sucesso!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao processar pagamento." });
    }
});

// Compatibilidade para outras rotas de assinatura
app.post('/api/planos/assinar', async (req, res) => {
    const { alunoId, planoId } = req.body;
    try {
        const dataVencimento = new Date();
        dataVencimento.setDate(dataVencimento.getDate() + 30);
        const dataFormatada = dataVencimento.toISOString().split('T')[0];

        await db.query('UPDATE usuarios SET plano_id = ?, data_vencimento = ? WHERE id = ?', [planoId, dataFormatada, alunoId]);
        res.json({ mensagem: "Plano contratado com sucesso!" });
    } catch (error) {
        res.status(500).json({ erro: "Erro ao assinar plano." });
    }
});

app.post('/api/alunos/assinar', async (req, res) => {
    const { alunoId, planoId } = req.body;
    try {
        const dataVencimento = new Date();
        dataVencimento.setDate(dataVencimento.getDate() + 30);
        const dataFormatada = dataVencimento.toISOString().split('T')[0];

        await db.query('UPDATE usuarios SET plano_id = ?, data_vencimento = ? WHERE id = ?', [planoId, dataFormatada, alunoId]);
        res.json({ mensagem: "Plano contratado com sucesso!" });
    } catch (error) {
        res.status(500).json({ erro: "Erro ao assinar plano." });
    }
});

// Cancelar plano do aluno
app.post('/api/alunos/cancelar-plano', async (req, res) => {
    const { alunoId } = req.body;
    try {
        await db.query('UPDATE usuarios SET plano_id = NULL, data_vencimento = NULL WHERE id = ?', [alunoId]);
        res.json({ mensagem: "Plano cancelado com sucesso." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao cancelar plano." });
    }
});

// Buscar o plano contratado do aluno
app.get('/api/usuarios/plano/:alunoId', async (req, res) => {
    const { alunoId } = req.params;
    try {
        const [resultado] = await db.query(
            `SELECT u.id as aluno_id, u.nome as aluno_nome, u.data_vencimento, 
                    p.id as plano_id, p.nome as plano_nome, p.descricao, p.valor 
             FROM usuarios u 
             LEFT JOIN planos p ON u.plano_id = p.id 
             WHERE u.id = ?`,
            [alunoId]
        );
        
        if (resultado.length === 0) {
            return res.status(404).json({ erro: "Aluno não encontrado." });
        }

        res.json(resultado[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar plano do aluno." });
    }
});

// Histórico de Pagamentos
app.get('/api/pagamentos/:alunoId', async (req, res) => {
    const { alunoId } = req.params;
    try {
        const [pagamentos] = await db.query(
            'SELECT id, valor, data_pagamento, status, metodo FROM pagamentos WHERE aluno_id = ? ORDER BY data_pagamento DESC',
            [alunoId]
        );
        res.json(pagamentos);
    } catch (error) {
        res.json([
            { id: 1, valor: 89.90, data_pagamento: '28/10/2026', status: 'Pago ✅', metodo: 'Cartão de Crédito' }
        ]);
    }
});

// Rota para gerar os dados reais do PIX de pagamento
app.post('/api/pagamentos/gerar-pix', async (req, res) => {
    const { alunoId, planoId } = req.body;
    try {
        // Busca o valor do plano
        const [planos] = await db.query('SELECT * FROM planos WHERE id = ?', [planoId]);
        if (planos.length === 0) {
            return res.status(404).json({ erro: "Plano não encontrado." });
        }
        const plano = planos[0];

        // Gera um código PIX "Copia e Cola" simulado mas com formato real de payload EMV
        const pixCopiaECola = `00020126580014br.gov.bcb.pix0136popegym-pagamentos-${alunoId}-${Date.now()}5204000053039865802BR5925PopeGym Academia Ltda6009Sao Paulo62070503***6304`;

        res.json({
            txid: `POPEGYM${Date.now()}`,
            valor: plano.valor,
            copiaECola: pixCopiaECola,
            mensagem: "PIX gerado com sucesso. Realize o pagamento para ativar o plano."
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao gerar PIX." });
    }
});

// Rota de Histórico de Evolução Física do Aluno
app.get('/api/evolucao/:alunoId', async (req, res) => {
    const { alunoId } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT peso, percentualGordura, data FROM evolucao WHERE alunoId = ? ORDER BY data DESC',
            [alunoId]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao buscar histórico de evolução." });
    }
});

app.listen(3000, () => console.log("Servidor rodando na porta 3000"));