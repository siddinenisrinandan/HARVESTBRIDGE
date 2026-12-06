import React, { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { transliterateToEnglish, containsIndianScript } from "@/lib/transliteration";

interface SpeakerButtonProps {
  text: string;
  lang?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const SpeakerButton: React.FC<SpeakerButtonProps> = ({
  text,
  lang = "en",
  className = "",
  size = "sm",
}) => {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const voicesReady = useRef(false);

  // Load voices asynchronously (Chrome often loads them after a delay)
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;

    const loadVoices = () => {
      window.speechSynthesis.getVoices();
      voicesReady.current = true;
    };

    // Try to load voices immediately
    loadVoices();

    // Some browsers fire 'voiceschanged' when ready
    window.speechSynthesis.onvoiceschanged = loadVoices;

    // Fallback timeout to ensure voices are loaded
    const timeout = setTimeout(loadVoices, 1000);

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      clearTimeout(timeout);
    };
  }, []);

  const speak = useCallback(() => {
    if (!("speechSynthesis" in window)) return;

    // Ensure voices are loaded
    window.speechSynthesis.getVoices();

    window.speechSynthesis.cancel();

    const isIndianLang =
      lang.startsWith("hi") ||
      lang.startsWith("te") ||
      lang.startsWith("pa") ||
      lang.startsWith("mr") ||
      lang.startsWith("gu") ||
      lang.startsWith("ta");

    // Determine the text to speak:
    // - If English language, speak as-is
    // - If Indian language with a native voice available, speak native text
    // - If Indian language falling back to English voice, transliterate to phonetic English
    let speakText = text;
    let speakLang = lang;

    if (isIndianLang && containsIndianScript(text)) {
      const voices = window.speechSynthesis.getVoices();
      const baseLang = lang.split("-")[0];
      const hasNativeVoice = voices.some((v) => v.lang.startsWith(baseLang));

      if (hasNativeVoice) {
        // Use native voice with native text
        speakText = text;
        speakLang = lang;
      } else {
        // Fallback to English voice with transliterated text
        speakText = transliterateToEnglish(text, baseLang);
        speakLang = "en-IN";
        // Try to find an Indian English voice for better accent
        const indianEnglishVoice = voices.find((v) => v.lang === "en-IN");
        if (indianEnglishVoice) {
          speakLang = "en-IN";
        } else {
          speakLang = "en-US";
        }
      }
    }

    const utterance = new SpeechSynthesisUtterance(speakText);
    utterance.lang = speakLang;
    utterance.rate = 0.85;
    utterance.pitch = 1;

    // Try multiple voice matching strategies for robustness
    const voices = window.speechSynthesis.getVoices();
    let preferredVoice: SpeechSynthesisVoice | null = null;

    // 1. Try exact language match
    preferredVoice = voices.find((v) => v.lang === speakLang) || null;

    // 2. Try base language match (e.g. 'te' from 'te-IN')
    if (!preferredVoice) {
      const baseLang = speakLang.split("-")[0];
      preferredVoice = voices.find((v) => v.lang.startsWith(baseLang)) || null;
    }

    // 3. Try Indian English fallback for Indian languages if Google Cloud voices aren't there
    if (!preferredVoice && isIndianLang) {
      preferredVoice =
        voices.find((v) => v.lang === "en-IN") ||
        voices.find((v) => v.lang.startsWith("en")) ||
        null;
    }

    // 4. Fallback to default
    if (!preferredVoice) {
      preferredVoice = voices[0] || null;
    }

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
    };
    utterance.onerror = (e) => {
      // Some browsers throw errors when speaking is interrupted; treat as normal stop
      if (e.error !== "canceled" && e.error !== "interrupted") {
        console.warn("Speech synthesis error:", e.error);
      }
      setIsSpeaking(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [text, lang]);

  const stop = useCallback(() => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-4.5 h-4.5",
    lg: "w-5 h-5",
  }[size];

  return (
    <button
      type="button"
      onClick={() => {
        if (isSpeaking) {
          stop();
        } else {
          speak();
        }
      }}
      aria-label="Listen to this section"
      className={`inline-flex items-center justify-center rounded-full transition-all duration-200 cursor-pointer text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 focus:outline-none ${
        isSpeaking
          ? "drop-shadow-[0_0_6px_rgba(16,185,129,0.9)] dark:drop-shadow-[0_0_6px_rgba(52,211,153,1)]"
          : "hover:drop-shadow-[0_0_4px_rgba(16,185,129,0.5)]"
      } ${sizeClasses} ${className}`}
    >
      {isSpeaking ? (
        <VolumeX className={sizeClasses} />
      ) : (
        <Volume2 className={sizeClasses} />
      )}
    </button>
  );
};
