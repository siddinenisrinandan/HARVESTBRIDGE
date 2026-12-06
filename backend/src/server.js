import express from "express";
import cors from "cors";
import { runAgent, synthesizeSpeech, geminiConfigured } from "./gemini.js";
import { initDb, dbStatus, saveExchange, getSessionMessages } from "./db.js";
import { getMandiPrices } from "./mandi.js";
import { mountMarketplace, MARKETPLACE_SCHEMA_SQL } from "./marketplace.js";
import { requireDb } from "./db.js";
import { sarvamConfigured, sarvamSpeak, sarvamTranscribe } from "./sarvam.js";
import { liveMandiLines } from "./mandi.js";
import { translateTexts, I18N_SCHEMA_SQL } from "./translate.js";
import { AUTH_SCHEMA_SQL, firebaseConfigured, signInWithFirebase, completeProfile, signOut, requireUser, requireRole } from "./auth.js";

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
      // allow same-machine tools (curl, Postman) that send no Origin header,
      // the configured origins, and the site opened from this computer on any local address/port
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin ?? "");
      if (!origin || isLocal || allowedOrigins.includes(origin)) return cb(null, true);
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
    tts: sarvamConfigured() ? "sarvam" : process.env.GEMINI_TTS_MODEL ? "gemini" : "browser",
    stt: sarvamConfigured() ? "sarvam" : "gemini",
    database: dbStatus().state,
    auth: firebaseConfigured() ? "google" : "not_configured",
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

    // Sarvam hears Indian-language speech better than the agent model; use it when a key is set.
    let voiceText = null;
    if (audioBase64 && sarvamConfigured()) {
      try {
        const heard = await sarvamTranscribe(audioBase64, typeof mimeType === "string" ? mimeType : "audio/wav");
        voiceText = heard.transcript || "";
        if (!voiceText) {
          return res.json({ transcript: "", language: heard.language || "en-IN", reply: "Sorry, I couldn't hear that. Please try again.", replyRoman: "Sorry, I couldn't hear that. Please try again.", actions: [] });
        }
      } catch (sarvamErr) {
        console.warn("[sarvam stt] falling back to Gemini:", sarvamErr.message);
      }
    }
    // live APMC prices from the Mandi Price API, so answers match the website's price table
    const mandiLines = await liveMandiLines(150).catch(() => []);
    const result = await runAgent({
      message: voiceText ?? text,
      audioBase64: voiceText !== null ? undefined : audioBase64,
      mimeType: typeof mimeType === "string" ? mimeType : undefined,
      history: Array.isArray(history) ? history : [],
      context: { ...(context && typeof context === "object" ? context : {}), mandiLines },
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
    res.json(sarvamConfigured()
      ? await sarvamSpeak(text, req.body?.language)
      : await synthesizeSpeech(text, req.body?.language));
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

/** GET /api/mandi/prices?state=Karnataka — live APMC prices (₹ per quintal), cached 30 min. */
app.get("/api/mandi/prices", async (req, res, next) => {
  try {
    const state = typeof req.query.state === "string" ? req.query.state.trim().slice(0, 60) : "";
    if (!state) return res.status(400).json({ error: "'state' is required, e.g. ?state=Karnataka" });
    res.json(await getMandiPrices(state));
  } catch (err) {
    next(err);
  }
});

/** Admin PIN is checked here on the server (set ADMIN_PIN in .env). */
const ADMIN_PIN = process.env.ADMIN_PIN?.trim() || "admin123";
function requireAdmin(req, res, next) {
  if (req.headers["x-admin-pin"] === ADMIN_PIN) return next();
  res.status(401).json({ error: "Admin PIN is wrong or missing." });
}
// ---- sign in with Google ----
app.post("/api/auth/google", async (req, res, next) => {
  try {
    res.json(await signInWithFirebase(req.body?.idToken, "google"));
  } catch (err) {
    next(err);
  }
});
app.post("/api/auth/phone", async (req, res, next) => {
  try {
    res.json(await signInWithFirebase(req.body?.idToken, "phone"));
  } catch (err) {
    next(err);
  }
});
app.get("/api/auth/me", requireUser, (req, res) => res.json({ account: req.account }));
app.post("/api/auth/profile", requireUser, async (req, res, next) => {
  try {
    res.json({ account: await completeProfile(req.account.uid, req.body ?? {}) });
  } catch (err) {
    next(err);
  }
});
app.post("/api/auth/logout", requireUser, async (req, res, next) => {
  try {
    await signOut(req.sessionToken);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

mountMarketplace(app, { requireAdmin, requireUser, requireRole, asyncRoute: (fn) => fn });

/** POST /api/translate  body: { lang: "te", texts: ["Sell Harvest Goods", ...] } -> { translations: { [english]: translated } } */
app.post("/api/translate", async (req, res, next) => {
  try {
    const lang = String(req.body?.lang ?? "");
    const texts = Array.isArray(req.body?.texts) ? req.body.texts.filter((t) => typeof t === "string") : [];
    if (!texts.length) return res.json({ translations: {} });
    res.json({ translations: await translateTexts(lang, texts) });
  } catch (err) {
    next(err);
  }
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500 && status !== 501) console.error("[api]", err);
  res.status(status).json({ error: err.message || "Something went wrong" });
});

await initDb();
if (dbStatus().state === "connected") {
  await requireDb().query(MARKETPLACE_SCHEMA_SQL);
  await requireDb().query(I18N_SCHEMA_SQL);
  await requireDb().query(AUTH_SCHEMA_SQL);
  console.log("[db] marketplace tables ready");
}
app.listen(PORT, (err) => {
  if (err) {
    console.error(
      err.code === "EADDRINUSE"
        ? `[api] Port ${PORT} is already in use: another backend is still running. Stop it (Ctrl+C in its terminal) and try again.`
        : `[api] Could not start: ${err.message}`
    );
    process.exit(1);
  }
  console.log(`HarvestBridge API on http://localhost:${PORT}`);
  console.log(`  Gemini: ${geminiConfigured() ? "configured" : "MISSING GEMINI_API_KEY"} · DB: ${dbStatus().state}`);
});
