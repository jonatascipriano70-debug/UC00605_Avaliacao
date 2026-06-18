// ============================================================
// Avaliacao Final - API REST de Catalogo de Filmes e Series
// ============================================================
//
// Implementa este servidor do zero usando:
//
// - express
// - dotenv
// - mysql2/promise
//
// A base de dados, a tabela e os dados iniciais devem ser criados
// no MySQL Workbench com o ficheiro database.sql.
//
// Rotas obrigatorias:
//
// GET    /api/estado
// GET    /api/filmes
// GET    /api/filmes/:id
// POST   /api/filmes
// PUT    /api/filmes/:id
// PATCH  /api/filmes/:id/visto
// DELETE /api/filmes/:id
//
// Testa tudo no Postman, Thunder Client ou Bruno.

// ============================================================
// Servidor API REST - Catálogo de Filmes e Séries
// ============================================================

require("dotenv").config();
const express = require("express");
const app = express();
const mysql = require("mysql2/promise");

const PORT = process.env.PORT || 3000;

// Configuração da Pool de conexões
const pool = mysql.createPool({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT || 3306),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
});

app.use(express.json());

// --- MIDDLEWARE DE VALIDAÇÃO ---
const generosValidos = ["drama", "ficcao", "acao", "animacao", "terror", "comedia", "documentario"];

function validarFilme(req, res, next) {
    const { titulo, realizador, genero, ano, tipo, avaliacao } = req.body;
    const erros = [];
    const anoAtual = new Date().getFullYear();

    if (!titulo || titulo.length < 2) erros.push("Título inválido");
    if (!realizador || realizador.length < 2) erros.push("Realizador inválido");
    if (!generosValidos.includes(genero)) erros.push("Género inválido");
    if (!ano || ano > anoAtual || ano < 1888) erros.push("Ano inválido");
    if (!["filme", "serie"].includes(tipo)) erros.push("Tipo deve ser 'filme' ou 'serie'");

    if (erros.length > 0) return res.status(400).json({ erros });
    next();
}

// --- ROTAS OBRIGATÓRIAS ---

// 1. Estado da API
app.get("/api/estado", async (req, res) => {
    try {
        await pool.execute("SELECT 1");
        res.status(200).json({ status: "online", database: "conectado" });
    } catch (erro) {
        res.status(500).json({ status: "erro", database: "offline" });
    }
});

// 2. Listar todos
app.get("/api/filmes", async (req, res) => {
    const [filmes] = await pool.execute("SELECT * FROM filmes");
    res.json(filmes);
});

// 3. Buscar um por ID
app.get("/api/filmes/:id", async (req, res) => {
    const [filmes] = await pool.execute("SELECT * FROM filmes WHERE id = ?", [req.params.id]);
    if (filmes.length === 0) return res.status(404).json({ mensagem: "Filme não encontrado" });
    res.json(filmes[0]);
});

// 4. Criar filme
app.post("/api/filmes", validarFilme, async (req, res) => {
    const { titulo, realizador, genero, ano, tipo, avaliacao, visto } = req.body;
    const sql = "INSERT INTO filmes (titulo, realizador, genero, ano, tipo, avaliacao, visto) VALUES (?,?,?,?,?,?,?)";
    const [result] = await pool.execute(sql, [titulo, realizador, genero, ano, tipo, avaliacao, visto || false]);
    res.status(201).json({ id: result.insertId, mensagem: "Filme criado com sucesso" });
});

// 5. Atualizar filme completo (PUT)
app.put("/api/filmes/:id", validarFilme, async (req, res) => {
    const { titulo, realizador, genero, ano, tipo, avaliacao, visto } = req.body;
    const sql = "UPDATE filmes SET titulo=?, realizador=?, genero=?, ano=?, tipo=?, avaliacao=?, visto=? WHERE id=?";
    const [result] = await pool.execute(sql, [titulo, realizador, genero, ano, tipo, avaliacao, visto, req.params.id]);
    
    if (result.affectedRows === 0) return res.status(404).json({ mensagem: "Filme não encontrado" });
    res.status(200).json({ mensagem: "Filme atualizado com sucesso" });
});

// 6. Atualizar apenas campo 'visto' (PATCH)
app.patch("/api/filmes/:id/visto", async (req, res) => {
    const { visto } = req.body;
    if (typeof visto !== 'boolean') return res.status(400).json({ mensagem: "Campo 'visto' deve ser true ou false" });

    const [result] = await pool.execute("UPDATE filmes SET visto = ? WHERE id = ?", [visto, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ mensagem: "Filme não encontrado" });
    res.status(200).json({ mensagem: "Estado 'visto' atualizado" });
});

// 7. Deletar filme
app.delete("/api/filmes/:id", async (req, res) => {
    const [result] = await pool.execute("DELETE FROM filmes WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ mensagem: "Filme não encontrado" });
    res.status(200).json({ mensagem: "Filme eliminado com sucesso" });
});

// --- TRATAMENTO DE ERROS ---
app.use((req, res) => res.status(404).json({ erro: "Rota não encontrada" }));
app.use((erro, req, res, next) => {
    console.error(erro.message);
    res.status(500).json({ erro: "Erro interno no servidor" });
});

// --- INICIALIZAÇÃO ---
app.listen(PORT, async () => {
    console.log(`Servidor a correr em http://localhost:${PORT}`);
    try {
        await pool.execute("SELECT 1");
        console.log("Ligado à base de dados MySQL");
    } catch (erro) {
        console.error("Erro na ligação SQL:", erro.message);
    }
});
    
