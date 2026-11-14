// Lists the Gemini models your API key can use, so you can pick GEMINI_MODEL / GEMINI_TTS_MODEL.
import { GoogleGenAI } from "@google/genai";

const key = process.env.GEMINI_API_KEY?.trim();
if (!key) {
  console.error("GEMINI_API_KEY is not set in backend/.env");
  process.exit(1);
}
const ai = new GoogleGenAI({ apiKey: key });
const pager = await ai.models.list();
const chat = [];
const tts = [];
for await (const m of pager) {
  const name = m.name.replace(/^models\//, "");
  if (!m.supportedActions?.includes("generateContent")) continue;
  (/tts/i.test(name) ? tts : chat).push(name);
}
console.log("Models for GEMINI_MODEL:\n  " + chat.join("\n  "));
console.log("\nModels for GEMINI_TTS_MODEL:\n  " + (tts.join("\n  ") || "(none)"));
