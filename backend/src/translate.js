/**
 * Website text translation for the language picker.
 *
 * Each English UI string is translated once with Gemini and stored in PostgreSQL
 * (table i18n_cache), so every later visitor gets it instantly and for free.
 */
import { GoogleGenAI, Type } from "@google/genai";
import { requireDb, dbStatus } from "./db.js";

export const UI_LANGUAGES = {
  hi: "Hindi",
  te: "Telugu",
  pa: "Punjabi",
  mr: "Marathi",
  gu: "Gujarati",
  ta: "Tamil",
  kn: "Kannada",
  ml: "Malayalam",
  bn: "Bengali",
  or: "Odia",
};

export const I18N_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS i18n_cache (
  lang        TEXT NOT NULL,
  source      TEXT NOT NULL,
  translated  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (lang, source)
);
`;

// Unicode block of each language's script. A translation must not contain any OTHER Indian script.
const SCRIPT = {
  hi: [0x0900, 0x097f], mr: [0x0900, 0x097f], bn: [0x0980, 0x09ff], pa: [0x0a00, 0x0a7f],
  gu: [0x0a80, 0x0aff], or: [0x0b00, 0x0b7f], ta: [0x0b80, 0x0bff], te: [0x0c00, 0x0c7f],
  kn: [0x0c80, 0x0cff], ml: [0x0d00, 0x0d7f],
};
const INDIC = /[ऀ-෿]/;
export function inRightScript(lang, text, source = "") {
  const [lo, hi] = SCRIPT[lang];
  let own = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c >= 0x0900 && c <= 0x0dff) {
      if (c < lo || c > hi) return false; // another Indian script slipped in
      own++;
    }
  }
  // written in the target script, or deliberately unchanged (names, codes like "GPS OK")
  return own > 0 || (source !== "" && text.trim() === source.trim());
}

const memory = new Map(); // `${lang}\u0000${source}` -> translated
const key = (lang, s) => `${lang}\u0000${s}`;
let client = null;
const ai = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() }));

async function fromDb(lang, sources) {
  if (dbStatus().state !== "connected" || !sources.length) return {};
  const { rows } = await requireDb().query(
    "SELECT source, translated FROM i18n_cache WHERE lang = $1 AND source = ANY($2::text[])",
    [lang, sources]
  );
  return Object.fromEntries(rows.map((r) => [r.source, r.translated]));
}

async function saveDb(lang, pairs) {
  if (dbStatus().state !== "connected" || !pairs.length) return;
  const values = [];
  const params = [];
  pairs.forEach(([s, t], i) => {
    params.push(lang, s, t);
    values.push(`($${i * 3 + 1}, $${i * 3 + 2}, $${i * 3 + 3})`);
  });
  await requireDb().query(
    `INSERT INTO i18n_cache (lang, source, translated) VALUES ${values.join(",")} ON CONFLICT (lang, source) DO NOTHING`,
    params
  );
}

async function askGemini(lang, texts) {
  const language = UI_LANGUAGES[lang];
  const models = [
    process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODEL || "").split(",").map((m) => m.trim()).filter(Boolean),
  ];
  const prompt = `Translate these user-interface texts from an Indian farmers' marketplace website into simple, everyday ${language} that farmers easily understand.
Rules:
- Return exactly ${texts.length} translations, in the same order.
- Keep numbers, ₹ amounts, units (kg, quintal, t), dates, email addresses and codes unchanged.
- Keep these names as they are: HarvestBridge, Krishi AI, APMC, SMS, UPI, GPS, OTP.
- Keep it short: a button label stays a short button label.
- Write in ${language} script.

Texts:
${texts.map((t, i) => `${i + 1}. ${t}`).join("\n")}`;

  let lastErr;
  for (const model of models) {
    try {
      const res = await ai().models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: { translations: { type: Type.ARRAY, items: { type: Type.STRING } } },
            required: ["translations"],
          },
        },
      });
      const out = JSON.parse(res.text ?? "{}").translations;
      if (Array.isArray(out) && out.length === texts.length) return out.map((t) => String(t ?? "").trim());
      lastErr = new Error(`model returned ${Array.isArray(out) ? out.length : 0} of ${texts.length} translations`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("translation failed");
}

/**
 * Translate UI strings. Cached in memory and PostgreSQL; only new strings reach Gemini.
 * @returns {Promise<Record<string,string>>} source -> translated
 */
export async function translateTexts(lang, texts) {
  if (!UI_LANGUAGES[lang]) {
    const err = new Error(`Unsupported language "${lang}".`);
    err.status = 400;
    throw err;
  }
  // only English source text: never re-translate text that is already in an Indian script
  const unique = [...new Set(texts.map((t) => String(t).trim()).filter((t) => t && t.length <= 400 && !INDIC.test(t)))].slice(0, 150);
  const result = {};
  let missing = [];
  for (const s of unique) {
    const hit = memory.get(key(lang, s));
    if (hit !== undefined) result[s] = hit;
    else missing.push(s);
  }
  const dbHits = await fromDb(lang, missing).catch(() => ({}));
  for (const [s, t] of Object.entries(dbHits)) {
    if (!inRightScript(lang, t, s)) continue;
    memory.set(key(lang, s), t);
    result[s] = t;
  }
  missing = missing.filter((s) => result[s] === undefined);

  // translate new strings in small batches so one bad batch doesn't lose the rest
  for (let i = 0; i < missing.length; i += 40) {
    const batch = missing.slice(i, i + 40);
    const translated = await askGemini(lang, batch);
    const good = [];
    batch.forEach((s, j) => {
      const t = translated[j];
      if (t && inRightScript(lang, t, s)) {
        good.push([s, t]);
        memory.set(key(lang, s), t);
        result[s] = t;
      } // wrong script or empty: leave it in English this time; it is retried on the next visit
    });
    if (good.length < batch.length) console.warn(`[i18n] ${lang}: rejected ${batch.length - good.length} translation(s) in the wrong script`);
    await saveDb(lang, good).catch((e) => console.warn("[i18n] cache save failed:", e.message));
  }
  return result;
}
