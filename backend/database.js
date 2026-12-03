require("dotenv").config();
const { Pool } = require("pg");

const isLocal = !process.env.DATABASE_URL ||
  process.env.DATABASE_URL.includes("localhost") ||
  process.env.DATABASE_URL.includes("127.0.0.1");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

pool.on("error", (err) => {
  console.error("Erro inesperado no pool do PostgreSQL:", err);
  process.exit(-1);
});

async function testarConexao() {
  try {
    const resultado = await pool.query("SELECT NOW() AS hora_atual");
    console.log("Banco de dados conectado:", resultado.rows[0].hora_atual);
  } catch (erro) {
    console.error("Falha ao conectar no PostgreSQL:", erro.message);
    process.exit(1);
  }
}

module.exports = { testarConexao, pool };