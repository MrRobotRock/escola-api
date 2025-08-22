const express = require('express');
const bodyParser = require('body-parser');
const pool = require('./config/database'); // Importa a conexão PostgreSQL

// Configuração do Express
const app = express();
app.use(bodyParser.json());

// Rotas para Alunos
app.post('/alunos', async (req, res) => {
    try {
        const { nome, matricula, email, turma_id } = req.body;
        const result = await pool.query(
            'INSERT INTO alunos (nome, matricula, email, turma_id) VALUES ($1, $2, $3, $4) RETURNING *',
            [nome, matricula, email, turma_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/alunos', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.*, t.nome as turma_nome 
            FROM alunos a 
            LEFT JOIN turmas t ON a.turma_id = t.id
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/alunos/:id', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.*, t.nome as turma_nome 
            FROM alunos a 
            LEFT JOIN turmas t ON a.turma_id = t.id 
            WHERE a.id = $1
        `, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Aluno não encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/alunos/:id', async (req, res) => {
    try {
        const { nome, matricula, email, turma_id } = req.body;
        const result = await pool.query(
            'UPDATE alunos SET nome = $1, matricula = $2, email = $3, turma_id = $4 WHERE id = $5 RETURNING *',
            [nome, matricula, email, turma_id, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Aluno não encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/alunos/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM alunos WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Aluno não encontrado' });
        }
        res.json({ message: 'Aluno removido com sucesso' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Rotas para Professores
app.post('/professores', async (req, res) => {
    try {
        const { nome, matricula, email, disciplina } = req.body;
        const result = await pool.query(
            'INSERT INTO professores (nome, matricula, email, disciplina) VALUES ($1, $2, $3, $4) RETURNING *',
            [nome, matricula, email, disciplina]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/professores', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM professores');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/professores/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM professores WHERE id = $1',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Professor não encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/professores/:id', async (req, res) => {
    try {
        const { nome, matricula, email, disciplina } = req.body;
        const result = await pool.query(
            'UPDATE professores SET nome = $1, matricula = $2, email = $3, disciplina = $4 WHERE id = $5 RETURNING *',
            [nome, matricula, email, disciplina, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Professor não encontrado' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/professores/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM professores WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Professor não encontrado' });
        }
        res.json({ message: 'Professor removido com sucesso' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Rotas para Turmas
app.post('/turmas', async (req, res) => {
    try {
        const { codigo, disciplina, professor_id } = req.body;
        const result = await pool.query(
            'INSERT INTO turmas (codigo, disciplina, professor_id) VALUES ($1, $2, $3) RETURNING *',
            [codigo, disciplina, professor_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/turmas', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT t.*, p.nome as professor_nome, 
            COUNT(a.id) as total_alunos
            FROM turmas t
            LEFT JOIN professores p ON t.professor_id = p.id
            LEFT JOIN alunos a ON a.turma_id = t.id
            GROUP BY t.id, p.nome
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/turmas/:id', async (req, res) => {
    try {
        const turmaResult = await pool.query(`
            SELECT t.*, p.nome as professor_nome 
            FROM turmas t 
            LEFT JOIN professores p ON t.professor_id = p.id 
            WHERE t.id = $1
        `, [req.params.id]);
        
        if (turmaResult.rows.length === 0) {
            return res.status(404).json({ error: 'Turma não encontrada' });
        }
        
        const alunosResult = await pool.query(
            'SELECT * FROM alunos WHERE turma_id = $1',
            [req.params.id]
        );
        
        const turma = {
            ...turmaResult.rows[0],
            alunos: alunosResult.rows
        };
        
        res.json(turma);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/turmas/:id', async (req, res) => {
    try {
        const { codigo, disciplina, professor_id } = req.body;
        const result = await pool.query(
            'UPDATE turmas SET codigo = $1, disciplina = $2, professor_id = $3 WHERE id = $4 RETURNING *',
            [codigo, disciplina, professor_id, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Turma não encontrada' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/turmas/:id', async (req, res) => {
    try {
        // Verifica se há alunos na turma
        const alunosResult = await pool.query(
            'SELECT COUNT(*) FROM alunos WHERE turma_id = $1',
            [req.params.id]
        );
        
        if (parseInt(alunosResult.rows[0].count) > 0) {
            return res.status(400).json({ error: 'Não é possível remover turma com alunos matriculados' });
        }
        
        const result = await pool.query(
            'DELETE FROM turmas WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Turma não encontrada' });
        }
        res.json({ message: 'Turma removida com sucesso' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Iniciar servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});