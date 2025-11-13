import express from "express";
import dotenv from "dotenv";
import pkg from "pg";
import { nanoid } from "nanoid";

dotenv.config();

const { Pool } = pkg;
const app = express();
app.use(express.json());

// Pool de conexões PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false
});

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const PORT = process.env.PORT || 3000;

// Valida se a URL começa com http ou https
function isValidUrl(url) {
  return /^https?:\/\/.+/.test(url);
}

// Cria tabela se não existir
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS short_links (
      id SERIAL PRIMARY KEY,
      short_id VARCHAR(10) UNIQUE NOT NULL,
      original_url TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      expires_at TIMESTAMP NULL
    );
  `);
  console.log("✅ Banco de dados pronto");
}

// Job simples de limpeza
async function cleanupExpiredLinks() {
  try {
    const result = await pool.query(
      "DELETE FROM short_links WHERE expires_at IS NOT NULL AND expires_at < NOW();"
    );
    if (result.rowCount > 0) {
      console.log(`🧹 Removidos ${result.rowCount} links expirados`);
    }
  } catch (err) {
    console.error("Erro ao limpar expirados:", err);
  }
}
// Executa a cada 6 horas
setInterval(cleanupExpiredLinks, 6 * 60 * 60 * 1000);

// Endpoint para encurtar URL
app.post("/shorten", async (req, res) => {
  try {
    const { url, ttl } = req.body;
    if (!url || !isValidUrl(url)) {
      return res.status(400).json({ error: "URL inválida" });
    }

    const shortId = nanoid(6);
    const expiresAt = ttl ? `NOW() + interval '${parseInt(ttl)} second'` : null;

    const query = `
      INSERT INTO short_links (short_id, original_url, expires_at)
      VALUES ($1, $2, ${expiresAt ? expiresAt : "NULL"})
      RETURNING short_id;
    `;
    await pool.query(query, [shortId, url]);

    const shortUrl = `${BASE_URL}/s/${shortId}`;
    console.log(`🔗 Encurtado: ${url} -> ${shortUrl}`);
    res.json({ shortUrl });
  } catch (err) {
    console.error("Erro ao encurtar URL:", err);
    res.status(500).json({ error: "Erro interno" });
  }
});

// Endpoint para redirecionar
app.get("/s/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      "SELECT original_url, expires_at FROM short_links WHERE short_id = $1",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Short ID não encontrado" });
    }

    const link = result.rows[0];

    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return res.status(410).json({ error: "Link expirado" });
    }

    console.log(`➡️  Redirecionando ${id} -> ${link.original_url}`);
    res.redirect(302, link.original_url);
  } catch (err) {
    console.error("Erro ao redirecionar:", err);
    res.status(500).json({ error: "Erro interno" });
  }
});

// Inicialização
app.listen(PORT, async () => {
  await initDb();
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});

