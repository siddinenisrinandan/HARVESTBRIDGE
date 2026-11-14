import express from "express";
import cors from "cors";
import { runAgent, synthesizeSpeech, geminiConfigured } from "./gemini.js";
import { initDb, dbStatus, saveExchange, getSessionMessages } from "./db.js";

/**
 * HarvestBridge API — JSON responses only (no web pages are served from here).
 */
const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:8080")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(
  cors({
    origin(origin, cb) {
      // allow same-machine tools (curl, Postman) that send no Origin header
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(Object.assign(new Error(`Origin ${origin} is not allowed (set ALLOWED_ORIGINS in .env)`), { status: 403 }));
    },
  })
);
app.use(express.json({ limit: "12mb" })); // voice clips are sent as base64

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "harvestbridge-backend",
    gemini: geminiConfigured() ? "configured" : "missing_api_key",
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    tts: process.env.GEMINI_TTS_MODEL ? "gemini" : "browser",
    database: dbStatus().state,
  });
});

/**
 * POST /api/agent/chat
 * body: { sessionId, message?, audioBase64?, mimeType?, history?: [{role,text}], context: {...} }
 * returns: { transcript, language, reply, actions: [...] }
 */
app.post("/api/agent/chat", async (req, res, next) => {
  try {
    const { sessionId, message, audioBase64, mimeType, history, context } = req.body ?? {};
    const text = typeof message === "string" ? message.trim().slice(0, 2000) : "";
    if (!text && !audioBase64) {
      return res.status(400).json({ error: "Send either 'message' (text) or 'audioBase64' (voice)." });
    }
    if (audioBase64 && typeof audioBase64 !== "string") {
      return res.status(400).json({ error: "'audioBase64' must be a base64 string." });
    }

    const result = await runAgent({
      message: text,
      audioBase64,
      mimeType: typeof mimeType === "string" ? mimeType : undefined,
      history: Array.isArray(history) ? history : [],
      context: context && typeof context === "object" ? context : {},
    });

    saveExchange({
      sessionId: String(sessionId || "anonymous").slice(0, 100),
      language: result.language,
      userText: result.transcript || text,
      replyText: result.reply,
      actions: result.actions,
      screen: context?.screen,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

/** POST /api/agent/speak  body: { text, language? }  returns: { audioBase64, mimeType } */
app.post("/api/agent/speak", async (req, res, next) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 1500) : "";
    if (!text) return res.status(400).json({ error: "'text' is required." });
    res.json(await synthesizeSpeech(text, req.body?.language));
  } catch (err) {
    next(err);
  }
});

/** GET /api/agent/history/:sessionId — saved conversation (needs PostgreSQL). */
app.get("/api/agent/history/:sessionId", async (req, res, next) => {
  try {
    const rows = await getSessionMessages(req.params.sessionId);
    if (rows === null) return res.status(503).json({ error: "Database is not connected." });
    res.json({ messages: rows });
  } catch (err) {
    next(err);
  }
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error("[api]", err);
  res.status(status).json({ error: err.message || "Something went wrong" });
});

await initDb();
app.listen(PORT, () => {
  console.log(`HarvestBridge API on http://localhost:${PORT}`);
  console.log(`  Gemini: ${geminiConfigured() ? "configured" : "MISSING GEMINI_API_KEY"} · DB: ${dbStatus().state}`);
});
