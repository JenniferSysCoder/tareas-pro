import express from "express";
import cors from "cors";
import pkg from "pg";

const { Pool } = pkg;

const app = express();
app.use(cors());
app.use(express.json());

const {
  DB_HOST = "localhost",
  DB_USER = "app",
  DB_PASSWORD = "secret",
  DB_NAME = "tareas",
  DB_PORT = "5432",
  PORT = 3000
} = process.env;

const pool = new Pool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  port: Number(DB_PORT)
});

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tareas (
      id SERIAL PRIMARY KEY,
      titulo TEXT NOT NULL,
      completada BOOLEAN NOT NULL DEFAULT FALSE,
      creada_en TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get("/tareas", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, titulo, completada, creada_en FROM tareas ORDER BY id DESC"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Error al obtener tareas" });
  }
});

app.post("/tareas", async (req, res) => {
  const { titulo } = req.body || {};
  if (!titulo || typeof titulo !== "string" || !titulo.trim()) {
    return res.status(400).json({ error: "Título requerido" });
  }
  try {
    const { rows } = await pool.query(
      "INSERT INTO tareas (titulo) VALUES ($1) RETURNING *",
      [titulo.trim()]
    );
    res.status(201).json(rows[0]);
  } catch {
    res.status(500).json({ error: "Error al crear tarea" });
  }
});

app.put("/tareas/:id", async (req, res) => {
  const { id } = req.params;
  const { completada, titulo } = req.body || {};

  try {
    if (typeof completada === "boolean") {
      const { rows } = await pool.query(
        "UPDATE tareas SET completada=$1 WHERE id=$2 RETURNING *",
        [completada, id]
      );
      if (!rows.length) return res.status(404).json({ error: "No encontrada" });
      return res.json(rows[0]);
    }

    if (titulo && titulo.trim()) {
      const { rows } = await pool.query(
        "UPDATE tareas SET titulo=$1 WHERE id=$2 RETURNING *",
        [titulo.trim(), id]
      );
      if (!rows.length) return res.status(404).json({ error: "No encontrada" });
      return res.json(rows[0]);
    }

    res.status(400).json({ error: "Datos inválidos" });
  } catch {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

app.delete("/tareas/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query("DELETE FROM tareas WHERE id=$1", [id]);
    if (!rowCount) return res.status(404).json({ error: "No encontrada" });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

app.listen(PORT, async () => {
  await ensureSchema();
  console.log(`🚀 API lista en http://localhost:${PORT}`);
});
