import pg from "pg";

/**
 * PostgreSQL connection. Optional: if DATABASE_URL is empty the API still works,
 * it just doesn't save conversations.
 */
let pool = null;
let status = { state: "not_configured", error: null };

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS agent_messages (
  id          BIGSERIAL PRIMARY KEY,
  session_id  TEXT        NOT NULL,
  role        TEXT        NOT NULL CHECK (role IN ('user', 'assistant')),
  language    TEXT,
  text        TEXT        NOT NULL,
  actions     JSONB,
  screen      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_messages_session_idx ON agent_messages (session_id, created_at);
`;

export async function initDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    status = { state: "not_configured", error: null };
    console.log("[db] DATABASE_URL not set — running without PostgreSQL.");
    return;
  }
  // Hosted databases (Supabase, Render) need SSL; a local database does not.
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
  const connectionString = local ? url : url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
  pool = new pg.Pool({
    connectionString,
    max: 5,
    ssl: local ? false : { rejectUnauthorized: false },
  });
  pool.on("error", (err) => {
    console.error("[db] pool error:", err.message);
    status = { state: "error", error: err.message };
  });
  try {
    await pool.query(SCHEMA_SQL);
    status = { state: "connected", error: null };
    console.log("[db] Connected to PostgreSQL and ensured tables exist.");
  } catch (err) {
    status = { state: "error", error: err.message };
    console.error("[db] Could not connect to PostgreSQL:", err.message);
  }
}

export function dbStatus() {
  return status;
}

/** The connection pool, or a clear 503 error when PostgreSQL isn't connected. */
export function requireDb() {
  if (!pool || status.state !== "connected") {
    const err = new Error("The database is not connected. Set DATABASE_URL in backend/.env and restart.");
    err.status = 503;
    throw err;
  }
  return pool;
}

/** Save one exchange. Never throws — logging must not break the agent. */
export async function saveExchange({ sessionId, language, userText, replyText, actions, screen }) {
  if (!pool || status.state !== "connected") return;
  try {
    await pool.query(
      `INSERT INTO agent_messages (session_id, role, language, text, actions, screen)
       VALUES ($1, 'user', $2, $3, NULL, $5), ($1, 'assistant', $2, $4, $6, $5)`,
      [sessionId, language, userText || "(audio)", replyText, screen, JSON.stringify(actions ?? [])]
    );
  } catch (err) {
    console.error("[db] saveExchange failed:", err.message);
  }
}

export async function getSessionMessages(sessionId, limit = 50) {
  if (!pool || status.state !== "connected") return null;
  const { rows } = await pool.query(
    `SELECT role, language, text, actions, screen, created_at
       FROM agent_messages WHERE session_id = $1
      ORDER BY created_at ASC, id ASC LIMIT $2`,
    [sessionId, limit]
  );
  return rows;
}

export { SCHEMA_SQL };
