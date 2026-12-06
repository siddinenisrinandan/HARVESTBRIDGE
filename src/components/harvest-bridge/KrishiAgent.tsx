import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, Loader2, Sparkles, X, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PRODUCT_OPTIONS } from "@/lib/mockData";
import { agentApi, AgentAction, AgentContext, SellFormFields } from "@/lib/agentApi";
import { startRecording, Recording } from "@/lib/voiceRecorder";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

interface KrishiAgentProps {
  /** "panel" = floating chat window, "inline" = compact bar inside a form */
  variant: "panel" | "inline";
  screen: AgentContext["screen"];
  /** Current Sell form values, so the agent knows what is already filled */
  getForm?: () => AgentContext["form"];
  onActions: (actions: AgentAction[]) => void;
  onClose?: () => void;
}

const SESSION_KEY = "harvestbridge_agent_session";
const getSessionId = () => {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "anonymous";
  }
};

/** Browsers load voices asynchronously; wait briefly for the list. */
const loadVoices = (): Promise<SpeechSynthesisVoice[]> =>
  new Promise((resolve) => {
    const now = window.speechSynthesis.getVoices();
    if (now.length) return resolve(now);
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    window.setTimeout(done, 1200);
  });

// Known female voices (Windows, Edge "Natural" online voices, Chrome Google voices).
const FEMALE_VOICE = /heera|swara|shruti|pallavi|sapna|neerja|aarohi|ananya|kavya|dhwani|vani|sobhana|kalpana|tanishaa|zira|aria|jenny|google|female/i;

/** Prefer: exact language → natural/online quality → female voice. */
const pickBestVoice = (candidates: SpeechSynthesisVoice[], code: string) => {
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase().replace("_", "-") === code ? 4 : 0) +
    (/natural|online|neural/i.test(v.name) ? 2 : 0) +
    (FEMALE_VOICE.test(v.name) ? 3 : 0);
  return [...candidates].sort((a, b) => score(b) - score(a))[0];
};

// Shared across both variants so the conversation continues when the form opens.
let sharedHistory: ChatTurn[] = [];

export const KrishiAgent: React.FC<KrishiAgentProps> = ({ variant, screen, getForm, onActions, onClose }) => {
  const { role, currentUser, mandiRates, language } = useAuth();
  const [turns, setTurns] = useState<ChatTurn[]>(sharedHistory);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const recRef = useRef<Recording | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);

  useEffect(
    () => () => {
      recRef.current?.cancel();
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
    },
    []
  );

  const pushTurns = (...t: ChatTurn[]) => {
    sharedHistory = [...sharedHistory, ...t].slice(-20);
    setTurns(sharedHistory);
  };

  const speak = async (text: string, roman: string, lang: string) => {
    if (!voiceOn || !text) return;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();

    // 1) Gemini voice, if the backend has a TTS model
    if (["gemini", "sarvam"].includes((await agentApi.health()).tts ?? "")) {
      try {
        const { audioBase64, mimeType } = await agentApi.speak(text, lang);
        const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
        audioRef.current = audio;
        await audio.play();
        return;
      } catch {
        // this reply only falls back to the browser voice; the next reply tries the server again
      }
    }

    // 2) Browser voice: a real voice for the language if installed,
    //    otherwise an Indian-English voice reading the romanized reply.
    if (!("speechSynthesis" in window)) return;
    const voices = await loadVoices();
    const code = (lang || "en-IN").toLowerCase();
    const base = code.split("-")[0];
    const native = pickBestVoice(voices.filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === base), code);
    const englishIndian =
      pickBestVoice(voices.filter((v) => v.lang.toLowerCase().replace("_", "-") === "en-in"), "en-in") ||
      pickBestVoice(voices.filter((v) => v.lang.toLowerCase().startsWith("en")), "en-in");

    const useNative = Boolean(native) || base === "en";
    const u = new SpeechSynthesisUtterance(useNative ? text : roman || text);
    const voice = useNative ? native ?? englishIndian : englishIndian;
    if (voice) u.voice = voice;
    u.lang = voice?.lang || (useNative ? code : "en-IN");
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  const buildContext = (): AgentContext => ({
    screen,
    uiLanguage: language,
    role,
    userName: currentUser?.name,
    form: getForm?.(),
    products: PRODUCT_OPTIONS.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      suggestedMandiRate: p.suggestedMandiRate,
      standardBagWeight: p.standardBagWeight,
    })),
    mandiRates: mandiRates.map((r) => ({
      commodity: r.commodity,
      marketName: r.marketName,
      state: r.state,
      todayPrice: r.todayPrice,
      trend: r.trend,
      changePercent: r.changePercent,
    })),
  });

  const send = async (payload: { message?: string; audioBase64?: string; mimeType?: string }) => {
    setBusy(true);
    setError(null);
    const history = sharedHistory.slice(-10);
    if (payload.message) pushTurns({ role: "user", text: payload.message });
    try {
      const result = await agentApi.chat({
        sessionId: getSessionId(),
        history,
        context: buildContext(),
        ...payload,
      });
      if (!payload.message) pushTurns({ role: "user", text: result.transcript || "🎤" });
      if (result.reply) pushTurns({ role: "assistant", text: result.reply });
      if (result.actions.length) onActions(result.actions);
      speak(result.reply, result.replyRoman, result.language);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  // Not a <form>: the inline bar lives inside the Sell form, and forms can't be nested.
  const submitText = () => {
    const msg = input.trim();
    if (!msg || busy) return;
    setInput("");
    send({ message: msg });
  };

  const stopAndSend = async () => {
    const rec = recRef.current;
    recRef.current = null;
    setRecording(false);
    if (!rec) return;
    try {
      const { base64, mimeType, seconds } = await rec.stop();
      if (seconds < 0.6) {
        setError("That was too short — hold the mic a little longer.");
        return;
      }
      send({ audioBase64: base64, mimeType });
    } catch {
      setError("Could not process the recording. Please try again or type.");
    }
  };

  const toggleMic = async () => {
    if (busy) return;
    if (recording) return stopAndSend();
    setError(null);
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    try {
      recRef.current = await startRecording(() => stopAndSend());
      setRecording(true);
    } catch (err) {
      setError(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow it in the browser, or type instead."
          : err instanceof Error
            ? err.message
            : "Microphone unavailable."
      );
    }
  };

  const lastReply = [...turns].reverse().find((t) => t.role === "assistant");

  const micButton = (
    <button
      type="button"
      onClick={toggleMic}
      disabled={busy}
      aria-label={recording ? "Stop and send" : "Speak"}
      className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-white transition-all disabled:opacity-50 ${
        recording ? "bg-red-600 animate-pulse" : "bg-[#1E5E3A] hover:bg-[#164c2d]"
      }`}
    >
      {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : recording ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-5 h-5" />}
    </button>
  );

  const inputRow = (
    <div className="flex items-center gap-2">
      {micButton}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault(); // also stops the surrounding Sell form from submitting
            submitText();
          }
        }}
        enterKeyHint="send"
        disabled={recording}
        placeholder={recording ? "Listening… tap ■ when done" : "Speak or type in any language…"}
        className="flex-1 min-w-0 h-11 px-3.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
      <button
        type="button"
        onClick={submitText}
        disabled={!input.trim() || busy}
        aria-label="Send"
        className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-[#1E5E3A] dark:text-emerald-400 disabled:opacity-40"
      >
        <Send className="w-4 h-4" />
      </button>
    </div>
  );

  if (variant === "inline") {
    return (
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Speak or type to fill this form
        </div>
        {inputRow}
        {(error || lastReply) && (
          <p className={`text-xs px-1 ${error ? "text-red-600 font-semibold" : "text-zinc-700 dark:text-zinc-300"}`}>
            {error ?? `🤖 ${lastReply?.text}`}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-4 right-3 left-3 sm:left-auto sm:right-4 z-50 sm:w-[400px] max-h-[70dvh] md:max-h-[75vh] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[#1E5E3A] text-white">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <div>
            <p className="text-sm font-black leading-none">Krishi AI</p>
            <p className="text-[11px] text-emerald-100/80">Talk in any language</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setVoiceOn((v) => !v);
              audioRef.current?.pause();
              window.speechSynthesis?.cancel();
            }}
            className="p-1.5 rounded-lg hover:bg-white/15"
            aria-label={voiceOn ? "Mute voice replies" : "Turn on voice replies"}
          >
            {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div ref={listRef} translate="no" className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[180px]">
        {turns.length === 0 && (
          <div className="text-center text-xs text-zinc-500 py-6 space-y-2">
            <p className="font-bold text-zinc-700 dark:text-zinc-200 text-sm">Namaste! How can I help?</p>
            <p>Try: “मुझे 50 बोरी गेहूं बेचना है” · “ఈరోజు బాస్మతి ధర ఎంత?” · “Open my profile”</p>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
                t.role === "user"
                  ? "bg-[#1E5E3A] text-white rounded-br-md"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-md"
              }`}
            >
              {t.text}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-sm flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…
            </div>
          </div>
        )}
      </div>

      {error && <p className="px-4 pb-1 text-xs font-semibold text-red-600">{error}</p>}
      <div className="p-3 border-t border-zinc-100 dark:border-zinc-800">{inputRow}</div>
    </div>
  );
};
