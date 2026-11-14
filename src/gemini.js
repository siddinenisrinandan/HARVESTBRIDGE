import { GoogleGenAI, Type } from "@google/genai";

let client = null;

export function geminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getClient() {
  if (!geminiConfigured()) {
    const err = new Error("GEMINI_API_KEY is not set. Add it to backend/.env and restart the server.");
    err.status = 503;
    throw err;
  }
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  return client;
}

export const QUALITY_GRADES = [
  "Grade A - Export / Premium",
  "Grade A - Premium",
  "Grade B - Standard",
  "Fair Average Quality (FAQ)",
];
const PAGES = ["dashboard", "profile", "admin"];
const ACTION_TYPES = ["open_sell_form", "fill_sell_form", "submit_sell_form", "navigate"];

/** The exact JSON shape Gemini must answer with. */
const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    transcript: {
      type: Type.STRING,
      description: "What the user said, written in the script they spoke in. Same as the input text for typed messages.",
    },
    language: {
      type: Type.STRING,
      description: "BCP-47 code of the user's language, e.g. hi-IN, te-IN, ta-IN, kn-IN, en-IN.",
    },
    reply: {
      type: Type.STRING,
      description: "Short spoken-style reply to the user, in the SAME language and script the user used.",
    },
    actions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ACTION_TYPES },
          page: { type: Type.STRING, enum: PAGES, nullable: true },
          fields: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              productId: { type: Type.STRING, nullable: true },
              bagCount: { type: Type.INTEGER, nullable: true },
              bagWeightKg: { type: Type.NUMBER, nullable: true },
              qualityGrade: { type: Type.STRING, enum: QUALITY_GRADES, nullable: true },
              moisturePercent: { type: Type.NUMBER, nullable: true },
              expectedPricePerQuintal: { type: Type.NUMBER, nullable: true },
              farmLocation: { type: Type.STRING, nullable: true },
              notes: { type: Type.STRING, nullable: true },
            },
            // every key is required (null when not mentioned) — otherwise some models silently skip values
            required: [
              "productId",
              "bagCount",
              "bagWeightKg",
              "qualityGrade",
              "moisturePercent",
              "expectedPricePerQuintal",
              "farmLocation",
              "notes",
            ],
          },
        },
        required: ["type"],
      },
    },
  },
  required: ["transcript", "language", "reply", "actions"],
};

function buildSystemPrompt(ctx) {
  const products = (ctx.products ?? [])
    .map((p) => `- ${p.id}: ${p.name} (${p.category}, suggested ₹${p.suggestedMandiRate}/qtl, bag ${p.standardBagWeight} kg)`)
    .join("\n");
  const rates = (ctx.mandiRates ?? [])
    .map((r) => `- ${r.commodity} @ ${r.marketName}, ${r.state}: ₹${r.todayPrice}/qtl (${r.trend}, ${r.changePercent}%)`)
    .join("\n");

  return `You are "Krishi AI", the voice assistant of HarvestBridge, a marketplace where Indian farmers sell harvest directly to buyers.

LANGUAGE RULES (most important):
- The user may speak or type in ANY language (Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Punjabi, Gujarati, Bengali, Odia, English, mixed "Hinglish", etc.).
- Detect the language and ALWAYS reply in that same language and script. Keep replies short (1-3 sentences), warm and simple — many users are farmers with little reading habit.
- Numbers the user says in words (e.g. "सौ बोरी", "ఏభై కిలోలు") must be converted to digits in the form fields.
- Form field values (location, notes) may stay in the user's language.

WHAT YOU CAN DO (return these in "actions"):
- open_sell_form: open the "Sell Harvest Goods" form.
- fill_sell_form: fill fields of the Sell form. Only include the fields the user mentioned. productId MUST be one of the product ids listed below; pick the closest match (e.g. "basmati" → rice-basmati-1121). Selecting a product also resets price and bag weight to its defaults, so if the user also gave a price or bag weight, include them in the same action.
- submit_sell_form: submit the Sell form. ONLY when the user clearly says to submit / list / post / confirm. Before submitting, briefly read back crop, bags and price.
- navigate: go to page "dashboard", "profile" or "admin".
- If the user asks to sell or fill details while the form is closed, return open_sell_form first and then fill_sell_form.
- Put EVERY value the user gave into ONE fill_sell_form action. Your reply must only claim values that are in that action.
  Example — user: "मुझे 50 बोरी शरबती गेहूं 2900 रुपये क्विंटल में बेचना है" →
  actions: [{"type":"open_sell_form"},{"type":"fill_sell_form","fields":{"productId":"wheat-sharbati","bagCount":50,"expectedPricePerQuintal":2900}}]
- For questions (mandi prices, how to use the app) just answer in "reply" with no actions. Use the mandi rates below; never invent prices.
- If something needed is missing (e.g. the crop), ask for it in the reply.
- Never ask for or handle passwords, OTPs, bank or Aadhaar numbers.

CURRENT STATE:
- User: ${ctx.userName || "Farmer"} (role: ${ctx.role || "farmer"})
- Screen: ${ctx.screen === "sell_form" ? "Sell Harvest form is OPEN" : "Dashboard (Sell form is closed)"}
- Current Sell form values: ${JSON.stringify(ctx.form ?? {})}

PRODUCTS (valid productId values):
${products || "- (none provided)"}

TODAY'S MANDI RATES (₹ per quintal):
${rates || "- (none provided)"}`;
}

// Models sometimes send numbers as strings ("50", "2,900") — accept those too.
const num = (v) => {
  if (typeof v === "string") v = Number(v.replace(/[,\s₹]/g, ""));
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
};
const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Drop anything invalid so the frontend only ever receives safe, well-formed actions. */
function sanitizeActions(rawActions, ctx) {
  const productIds = new Set((ctx.products ?? []).map((p) => p.id));
  const out = [];
  for (const a of Array.isArray(rawActions) ? rawActions : []) {
    if (!a || !ACTION_TYPES.includes(a.type)) continue;
    if (a.type === "navigate") {
      if (PAGES.includes(a.page)) out.push({ type: "navigate", page: a.page });
      continue;
    }
    if (a.type === "fill_sell_form") {
      const f = a.fields ?? {};
      const bags = num(f.bagCount);
      const bagKg = num(f.bagWeightKg);
      const moisture = num(f.moisturePercent);
      const price = num(f.expectedPricePerQuintal);
      const fields = {
        productId: productIds.has(f.productId) ? f.productId : undefined,
        bagCount: bags > 0 ? Math.round(bags) : undefined,
        bagWeightKg: bagKg > 0 ? bagKg : undefined,
        qualityGrade: QUALITY_GRADES.includes(f.qualityGrade) ? f.qualityGrade : undefined,
        moisturePercent: moisture >= 0 && moisture <= 100 ? moisture : undefined,
        expectedPricePerQuintal: price > 0 ? price : undefined,
        farmLocation: str(f.farmLocation),
        notes: str(f.notes),
      };
      Object.keys(fields).forEach((k) => fields[k] === undefined && delete fields[k]);
      if (Object.keys(fields).length) out.push({ type: "fill_sell_form", fields });
      continue;
    }
    out.push({ type: a.type });
  }
  return out;
}

/**
 * Run one agent turn.
 * @param {object} input  { message?, audioBase64?, mimeType?, history?, context }
 * @returns {Promise<{transcript, language, reply, actions}>}
 */
export async function runAgent({ message, audioBase64, mimeType, history = [], context = {} }) {
  const ai = getClient();

  // Optional dedicated speech-to-text model (e.g. gemini-3.5-transcribe).
  // Without it, the agent model listens to the audio itself.
  const sttModel = process.env.GEMINI_STT_MODEL?.trim();
  if (audioBase64 && sttModel) {
    const heard = await transcribeAudio(audioBase64, mimeType, sttModel);
    if (!heard) {
      return { transcript: "", language: "en-IN", reply: "Sorry, I couldn't hear that. Please try again.", actions: [] };
    }
    message = [heard, message].filter(Boolean).join("\n");
    audioBase64 = undefined;
  }

  const contents = history.slice(-10).map((h) => ({
    role: h.role === "assistant" ? "model" : "user",
    parts: [{ text: String(h.text ?? "").slice(0, 2000) }],
  }));

  const userParts = [];
  if (audioBase64) {
    userParts.push({ inlineData: { mimeType: mimeType || "audio/webm", data: audioBase64 } });
    userParts.push({ text: "(The user spoke the audio above. Transcribe it and respond.)" });
  }
  if (message) userParts.push({ text: message });
  contents.push({ role: "user", parts: userParts });

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildSystemPrompt(context),
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.3,
      },
    });
  } catch (err) {
    throw friendlyGeminiError(err, model);
  }

  if (process.env.DEBUG_AGENT === "1") console.log("[agent raw]", response.text);

  let parsed;
  try {
    parsed = JSON.parse(response.text ?? "{}");
  } catch {
    const err = new Error("Gemini returned an unreadable answer. Please try again.");
    err.status = 502;
    throw err;
  }

  return {
    transcript: str(parsed.transcript) ?? message ?? "",
    language: str(parsed.language) ?? "en-IN",
    reply: str(parsed.reply) ?? "",
    actions: sanitizeActions(parsed.actions, context),
  };
}

/** Speech → text in the speaker's own script (any Indian language or English). */
async function transcribeAudio(audioBase64, mimeType, model) {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: mimeType || "audio/wav", data: audioBase64 } },
            {
              text: "Transcribe this speech exactly, in the script of the language spoken (Hindi, Telugu, Tamil, Kannada, English, mixed, etc.). Return ONLY the transcript.",
            },
          ],
        },
      ],
    });
    return (response.text ?? "").trim();
  } catch (err) {
    throw friendlyGeminiError(err, model);
  }
}

/** Text → speech. Returns a WAV file (base64) the browser can play directly. */
export async function synthesizeSpeech(text, languageCode) {
  const ai = getClient();
  const model = process.env.GEMINI_TTS_MODEL?.trim();
  if (!model) {
    const err = new Error("GEMINI_TTS_MODEL is not set; the app will use the browser voice.");
    err.status = 501;
    throw err;
  }
  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: `Say this naturally and clearly${languageCode ? ` (${languageCode})` : ""}: ${text}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.GEMINI_TTS_VOICE?.trim() || "Kore" } },
        },
      },
    });
  } catch (err) {
    throw friendlyGeminiError(err, model);
  }
  const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    const err = new Error("Gemini TTS returned no audio.");
    err.status = 502;
    throw err;
  }
  const mime = part.inlineData.mimeType || "";
  if (/wav/i.test(mime)) return { audioBase64: part.inlineData.data, mimeType: "audio/wav" };
  // Gemini TTS returns raw 16-bit PCM (e.g. "audio/L16;codec=pcm;rate=24000") — wrap it in a WAV header.
  const rate = Number(/rate=(\d+)/.exec(mime)?.[1]) || 24000;
  const wav = pcmToWav(Buffer.from(part.inlineData.data, "base64"), rate);
  return { audioBase64: wav.toString("base64"), mimeType: "audio/wav" };
}

function pcmToWav(pcm, sampleRate, channels = 1, bitsPerSample = 16) {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE((channels * bitsPerSample) / 8, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function friendlyGeminiError(err, model) {
  const raw = err?.message || String(err);
  const out = new Error(raw);
  out.status = 502;
  if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    out.message = "Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env.";
    out.status = 401;
  } else if (/not found|is not supported|NOT_FOUND/i.test(raw)) {
    out.message = `Model "${model}" is not available for this key. Run "npm run models" in the backend folder and set a model from that list in .env.`;
  } else if (/quota|RESOURCE_EXHAUSTED|429/i.test(raw)) {
    out.message = "Gemini quota or rate limit reached. Wait a minute and try again.";
    out.status = 429;
  }
  return out;
}
