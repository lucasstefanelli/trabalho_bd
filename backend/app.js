require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { testarConexao, pool } = require("./database");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function tratarErroBanco(error, res) {
  if (error.code === "22P02") {
    return res.status(400).json({ erro: "Formato de dado ou identificador inválido." });
  }
  if (error.code === "23502") {
    return res.status(400).json({ erro: `Campo obrigatório ausente: ${error.column || "verifique os dados enviados"}.` });
  }
  if (error.code === "23503") {
    return res.status(400).json({ erro: "Usuário ou especialidade informados não existem." });
  }
  if (error.code === "22001") {
    return res.status(400).json({ erro: "Um ou mais campos excedem o tamanho máximo permitido." });
  }
  if (error.code === "22007" || error.code === "22008") {
    return res.status(400).json({ erro: "Formato de data inválido. Utilize o padrão YYYY-MM-DD." });
  }
  console.error("Erro interno:", error);
  return res.status(500).json({ erro: "Erro interno no servidor." });
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.status(200).json({ status: "ok" });
  } catch (error) {
    return res.status(503).json({ status: "indisponivel" });
  }
});

app.get("/casos", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM caso ORDER BY id_caso ASC");
    return res.status(200).json(rows);
  } catch (error) {
    return tratarErroBanco(error, res);
  }
});

app.get("/casos/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID do caso inválido." });
  }

  try {
    const { rows } = await pool.query("SELECT * FROM caso WHERE id_caso = $1", [id]);
    if (rows.length === 0) {
      return res.status(404).json({ erro: "Caso não encontrado." });
    }
    return res.status(200).json(rows[0]);
  } catch (error) {
    return tratarErroBanco(error, res);
  }
});

app.post("/casos", async (req, res) => {
  const {
    titulo,
    descricao,
    idade_paciente,
    sexo_paciente,
    status,
    data_de_inicio,
    data_de_fim,
    fk_usuario_id,
    fk_especialidade_id
  } = req.body;

  if (!titulo || !descricao || !data_de_inicio || !fk_usuario_id || !fk_especialidade_id) {
    return res.status(400).json({
      erro: "Campos obrigatórios: titulo, descricao, data_de_inicio, fk_usuario_id e fk_especialidade_id."
    });
  }

  if (sexo_paciente && String(sexo_paciente).trim().length > 1) {
    return res.status(400).json({ erro: "O campo sexo_paciente deve ter no máximo 1 caractere." });
  }

  try {
    const query = `
      INSERT INTO caso (
        titulo,
        descricao,
        idade_paciente,
        sexo_paciente,
        status,
        data_de_inicio,
        data_de_fim,
        fk_usuario_id,
        fk_especialidade_id
      ) VALUES ($1, $2, $3, $4, COALESCE($5, 'ABERTO'), $6, $7, $8, $9)
      RETURNING *
    `;

    const valores = [
      String(titulo).trim(),
      String(descricao).trim(),
      idade_paciente ?? null,
      sexo_paciente ? String(sexo_paciente).trim().toUpperCase() : null,
      status ? String(status).trim() : null,
      data_de_inicio,
      data_de_fim ?? null,
      fk_usuario_id,
      fk_especialidade_id
    ];

    const { rows } = await pool.query(query, valores);
    return res.status(201).json(rows[0]);
  } catch (error) {
    return tratarErroBanco(error, res);
  }
});

app.patch("/casos/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID do caso inválido." });
  }

  const {
    titulo,
    descricao,
    idade_paciente,
    sexo_paciente,
    status,
    data_de_inicio,
    data_de_fim,
    fk_usuario_id,
    fk_especialidade_id
  } = req.body;

  if (sexo_paciente && String(sexo_paciente).trim().length > 1) {
    return res.status(400).json({ erro: "O campo sexo_paciente deve ter no máximo 1 caractere." });
  }

  try {
    const query = `
      UPDATE caso
      SET
        titulo = COALESCE($1, titulo),
        descricao = COALESCE($2, descricao),
        idade_paciente = COALESCE($3, idade_paciente),
        sexo_paciente = COALESCE($4, sexo_paciente),
        status = COALESCE($5, status),
        data_de_inicio = COALESCE($6, data_de_inicio),
        data_de_fim = COALESCE($7, data_de_fim),
        fk_usuario_id = COALESCE($8, fk_usuario_id),
        fk_especialidade_id = COALESCE($9, fk_especialidade_id)
      WHERE id_caso = $10
      RETURNING *
    `;

    const valores = [
      titulo ? String(titulo).trim() : null,
      descricao ? String(descricao).trim() : null,
      idade_paciente ?? null,
      sexo_paciente ? String(sexo_paciente).trim().toUpperCase() : null,
      status ? String(status).trim() : null,
      data_de_inicio ?? null,
      data_de_fim ?? null,
      fk_usuario_id ?? null,
      fk_especialidade_id ?? null,
      id
    ];

    const { rows } = await pool.query(query, valores);
    if (rows.length === 0) {
      return res.status(404).json({ erro: "Caso não encontrado." });
    }
    return res.status(200).json(rows[0]);
  } catch (error) {
    return tratarErroBanco(error, res);
  }
});

app.delete("/casos/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID do caso inválido." });
  }

  try {
    const { rowCount } = await pool.query("DELETE FROM caso WHERE id_caso = $1", [id]);
    if (rowCount === 0) {
      return res.status(404).json({ erro: "Caso não encontrado." });
    }
    return res.status(200).json({ mensagem: "Caso removido com sucesso." });
  } catch (error) {
    return tratarErroBanco(error, res);
  }
});

app.use((req, res) => {
  return res.status(404).json({ erro: "Rota não encontrada." });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ erro: "JSON inválido no corpo da requisição." });
  }
  console.error("Erro não tratado:", err);
  return res.status(500).json({ erro: "Erro interno no servidor." });
});

async function iniciarServidor() {
  await testarConexao();
  app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });
}

iniciarServidor();