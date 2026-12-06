import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { AGENT_API_URL } from "@/lib/agentApi";

/**
 * Translates the whole page into the language chosen in the language picker.
 *
 * It swaps English text, placeholders and tooltips for translations from the backend
 * (/api/translate — Gemini, cached in PostgreSQL) and keeps them in place while React
 * updates the page. Switching back to English restores the original text.
 *
 * Mark anything that must stay as-is with translate="no" (brand name, chat messages, …).
 */
const ATTRS = ["placeholder", "title", "aria-label"] as const;
const HAS_WORDS = /[A-Za-z]{2,}/;
const INDIC = /[ऀ-෿]/; // Devanagari … Malayalam: any Indian script we may have written
const NOT_TEXT = /^[\s\d₹.,:;%/+\-–—()•·×|#*]*$/;
const LOOKS_LIKE_DATA = /@[\w-]+\.|^https?:|^[A-Z0-9_-]{6,}$/; // emails, links, codes/IDs
const SKIP_SELECTOR = '[translate="no"], script, style, noscript, textarea, code, pre';

const originals = new WeakMap<Text, string>(); // text node -> its English text
const written = new WeakMap<Text, string>(); // text node -> the translation we wrote

// Only English text is ever sent for translation (never an earlier translation).
const shouldTranslate = (s: string) =>
  s.length <= 400 && HAS_WORDS.test(s) && !INDIC.test(s) && !NOT_TEXT.test(s) && !LOOKS_LIKE_DATA.test(s);
// v3: earlier caches could hold translations in the wrong script, so they are ignored
const storageKey = (lang: string) => `harvestbridge_i18n_v3_${lang}`;

// Unicode block of each language's script: a translation may not contain any other Indian script.
const SCRIPT_RANGE: Record<string, [number, number]> = {
  hi: [0x0900, 0x097f], mr: [0x0900, 0x097f], bn: [0x0980, 0x09ff], pa: [0x0a00, 0x0a7f],
  gu: [0x0a80, 0x0aff], or: [0x0b00, 0x0b7f], ta: [0x0b80, 0x0bff], te: [0x0c00, 0x0c7f],
  kn: [0x0c80, 0x0cff], ml: [0x0d00, 0x0d7f],
};
function inRightScript(lang: string, text: string) {
  const range = SCRIPT_RANGE[lang];
  if (!range) return false;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x0900 && c <= 0x0dff && (c < range[0] || c > range[1])) return false;
  }
  return true;
}

function loadCache(lang: string): Map<string, string> {
  try {
    localStorage.removeItem(`harvestbridge_i18n_${lang}`); // drop older caches
    localStorage.removeItem(`harvestbridge_i18n_v2_${lang}`);
  } catch {
    // ignore
  }
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(storageKey(lang)) || "{}")) as [string, string][];
    return new Map(saved.filter(([, t]) => typeof t === "string" && inRightScript(lang, t)));
  } catch {
    return new Map();
  }
}

function saveCache(lang: string, cache: Map<string, string>) {
  try {
    localStorage.setItem(storageKey(lang), JSON.stringify(Object.fromEntries(cache)));
  } catch {
    // storage full or blocked — translations still work for this visit
  }
}

/** Put the English text back everywhere (used before switching to any other language). */
function restoreEnglish(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const orig = originals.get(n);
    const cur = n.nodeValue ?? "";
    const showsTranslation = written.get(n) === cur || (INDIC.test(cur) && cur !== orig);
    if (orig !== undefined && HAS_WORDS.test(orig) && showsTranslation) n.nodeValue = orig;
    written.delete(n);
  }
  for (const attr of ATTRS) {
    root.querySelectorAll<HTMLElement>(`[data-i18n-${attr}]`).forEach((el) => {
      const orig = el.getAttribute(`data-i18n-${attr}`);
      const cur = el.getAttribute(attr) ?? "";
      if (orig !== null && (cur === el.getAttribute(`data-i18n-${attr}-out`) || (INDIC.test(cur) && cur !== orig))) el.setAttribute(attr, orig);
      el.removeAttribute(`data-i18n-${attr}`);
      el.removeAttribute(`data-i18n-${attr}-out`);
    });
  }
}

export const PageTranslator: React.FC = () => {
  const { language } = useAuth();

  useEffect(() => {
    document.documentElement.lang = language;
    const root = document.body;

    // ---------- English: put every original back ----------
    if (language === "en") {
      restoreEnglish(root);
      return;
    }

    // ---------- Other languages ----------
    const cache = loadCache(language);
    const pending = new Set<string>();
    let flushTimer: number | undefined;
    let cancelled = false;

    const translateTextNode = (node: Text) => {
      const value = node.nodeValue ?? "";
      if (written.get(node) === value) return; // our own translation
      if (node.parentElement?.closest(SKIP_SELECTOR)) return;
      const known = originals.get(node);
      // still showing a translation from another language? translate from the English original instead
      const source = known !== undefined && HAS_WORDS.test(known) && INDIC.test(value) && value !== known ? known : value;
      originals.set(node, source); // otherwise React wrote new English text
      const key = source.trim();
      if (!shouldTranslate(key)) return;
      const t = cache.get(key);
      if (t === undefined) {
        pending.add(key);
        return;
      }
      const out = source.replace(key, t);
      written.set(node, out);
      if (node.nodeValue !== out) node.nodeValue = out;
    };

    const translateAttrs = (el: Element) => {
      if (el.closest(SKIP_SELECTOR)) return;
      for (const attr of ATTRS) {
        const cur = el.getAttribute(attr);
        if (cur === null || cur === el.getAttribute(`data-i18n-${attr}-out`)) continue;
        const key = cur.trim();
        if (!shouldTranslate(key)) continue;
        el.setAttribute(`data-i18n-${attr}`, cur);
        const t = cache.get(key);
        if (t === undefined) {
          pending.add(key);
          continue;
        }
        el.setAttribute(`data-i18n-${attr}-out`, t);
        el.setAttribute(attr, t);
      }
    };

    const scan = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) return translateTextNode(node as Text);
      if (!(node instanceof Element)) return;
      if (node.matches?.(SKIP_SELECTOR)) return;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) translateTextNode(n);
      translateAttrs(node);
      node.querySelectorAll("[placeholder], [title], [aria-label]").forEach(translateAttrs);
      scheduleFlush();
    };

    const flush = async () => {
      if (!pending.size || cancelled) return;
      const texts = [...pending].slice(0, 120);
      texts.forEach((t) => pending.delete(t));
      try {
        const res = await fetch(`${AGENT_API_URL}/api/translate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang: language, texts }),
        });
        if (!res.ok) return;
        const { translations } = (await res.json()) as { translations: Record<string, string> };
        if (cancelled) return;
        for (const [s, t] of Object.entries(translations)) if (inRightScript(language, t)) cache.set(s, t);
        saveCache(language, cache);
        scan(root); // apply what just arrived
      } catch {
        // backend unreachable — page stays in English and retries on the next change
      }
      if (pending.size) scheduleFlush();
    };

    function scheduleFlush() {
      if (!pending.size) return;
      window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flush, 300);
    }

    scan(root);

    let frame = 0;
    const dirty = new Set<Node>();
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "childList") r.addedNodes.forEach((n) => dirty.add(n));
        else dirty.add(r.target);
      }
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          const nodes = [...dirty];
          dirty.clear();
          nodes.forEach((n) => n.isConnected && scan(n));
        });
    });
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      restoreEnglish(root); // e.g. Telugu -> Punjabi: start again from the English text
      window.clearTimeout(flushTimer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [language]);

  return null;
};
