/**
 * Sarvam AI speech for Indian languages (https://docs.sarvam.ai).
 *  - text-to-speech  (Bulbul)  -> natural voices in 11 Indian languages + English
 *  - speech-to-text  (Saaras)  -> transcribes Indian-language speech, auto-detects the language
 *
 * Uses the SARVAM_API_KEY from backend/.env. The key is only ever sent to api.sarvam.ai.
 */
const BASE = "https://api.sarvam.ai";

// Languages Sarvam text-to-speech supports (BCP-47 codes used by the app)
const TTS_LANGS = new Set(["bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN"]);

// Female voice per language. bulbul:v4-flash has native voices for most languages;
// Tamil, Punjabi and Odia have no female v4 voice, so they use bulbul:v3's "priya".
const FEMALE_VOICES = {
  "te-IN": { model: "bulbul:v4-flash", speaker: "pooja_te_conversation" },
  "hi-IN": { model: "bulbul:v4-flash", speaker: "ritu_hi_conversation" },
  "kn-IN": { model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational" },
  "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational" },
  "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational" },
  "en-IN": { model: "bulbul:v4-flash", speaker: "ishita_en_customer" },
  "ta-IN": { model: "bulbul:v3", speaker: "priya" },
  "pa-IN": { model: "bulbul:v3", speaker: "priya" },
  "od-IN": { model: "bulbul:v3", speaker: "priya" },
};

export function sarvamConfigured() {
  return Boolean(process.env.SARVAM_API_KEY?.trim());
}

function key() {
  const k = process.env.SARVAM_API_KEY?.trim();
  if (!k) {
    const err = new Error("SARVAM_API_KEY is not set in backend/.env.");
    err.status = 501;
    throw err;
  }
  return k;
}

async function sarvamError(res) {
  const body = await res.json().catch(() => ({}));
  const msg = body?.error?.message || `Sarvam returned ${res.status}`;
  const err = new Error(`Sarvam: ${msg}`);
  err.status = res.status === 401 || res.status === 403 ? 401 : res.status === 429 ? 429 : 502;
  return err;
}

/** Text -> WAV audio (base64). Speaks Indian languages natively. */
export async function sarvamSpeak(text, languageCode) {
  const code = languageCode === "or-IN" ? "od-IN" : languageCode; // Sarvam writes Odia as od-IN
  const lang = TTS_LANGS.has(code) ? code : "en-IN";
  // A fixed speaker in .env (SARVAM_TTS_SPEAKER) wins; otherwise use the female voice for this language.
  const fixedSpeaker = process.env.SARVAM_TTS_SPEAKER?.trim();
  const voice = fixedSpeaker
    ? { model: process.env.SARVAM_TTS_MODEL?.trim() || "bulbul:v4-flash", speaker: fixedSpeaker }
    : FEMALE_VOICES[lang];
  const res = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": key(), "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.slice(0, 2500),
      language_code: lang,
      model: voice.model,
      speaker: voice.speaker,
      output_audio_codec: "wav",
      // speaking speed: 0.5 (slow) – 2.0 (fast); farmers prefer a calm pace
      pace: Math.min(2, Math.max(0.5, Number(process.env.SARVAM_TTS_PACE) || 0.8)),
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw await sarvamError(res);
  const json = await res.json();
  const audio = Array.isArray(json.audios) ? json.audios.join("") : "";
  if (!audio) {
    const err = new Error("Sarvam returned no audio.");
    err.status = 502;
    throw err;
  }
  return { audioBase64: audio, mimeType: "audio/wav" };
}

/** Speech (WAV/WebM base64) -> text, with automatic language detection. */
export async function sarvamTranscribe(audioBase64, mimeType) {
  const bytes = Buffer.from(audioBase64, "base64");
  const ext = /webm/i.test(mimeType) ? "webm" : /mp4|m4a/i.test(mimeType) ? "m4a" : "wav";
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mimeType || "audio/wav" }), `speech.${ext}`);
  form.append("model", process.env.SARVAM_STT_MODEL?.trim() || "saaras:v4");
  form.append("mode", "transcribe");
  // language_code omitted -> Sarvam detects the language itself

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": key() },
    body: form,
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw await sarvamError(res);
  const json = await res.json();
  return {
    transcript: String(json.transcript ?? "").trim(),
    language: json.language_code || null,
  };
}
