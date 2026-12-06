// Creates the tables in the database named in DATABASE_URL and reports success.
import { initDb, dbStatus } from "../src/db.js";

await initDb();
const s = dbStatus();
if (s.state === "connected") {
  console.log("✅ PostgreSQL ready (tables created).");
  process.exit(0);
}
console.error(s.state === "not_configured" ? "DATABASE_URL is empty in backend/.env" : `❌ ${s.error}`);
process.exit(1);
