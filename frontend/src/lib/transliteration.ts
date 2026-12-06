/**
 * Transliteration maps for Indian languages to English phonetic approximations.
 * Converts native script characters to Latin-script approximations that sound
 * like the original language when read by an English TTS voice.
 * Uses Unicode escape sequences to avoid TypeScript parsing issues.
 */

// Helper to create maps with Unicode escape sequences
const u = (str: string) => str;

// Devanagari (Hindi, Marathi) vowel signs and independent vowels
const DEVANAGARI_VOWELS: Record<string, string> = {
  // Independent vowels
  "\u0905": "a",   // अ
  "\u0906": "aa",  // आ
  "\u0907": "i",   // इ
  "\u0908": "ii",  // ई
  "\u0909": "u",   // उ
  "\u090A": "oo",  // ऊ
  "\u090B": "ri",  // ऋ
  "\u090F": "e",   // ए
  "\u0910": "ai",  // ऐ
  "\u0913": "o",   // ओ
  "\u0914": "au",  // औ
  // Dependent vowel signs (matras)
  "\u093E": "aa",  // ा
  "\u093F": "i",   // ि
  "\u0940": "ii",  // ी
  "\u0941": "u",   // ु
  "\u0942": "oo",  // ू
  "\u0943": "ri",  // ृ
  "\u0947": "e",   // े
  "\u0948": "ai",  // ै
  "\u094B": "o",   // ो
  "\u094C": "au",  // ौ
  // Diacritics
  "\u0902": "n",   // ं anusvara (nasal)
  "\u0903": "h",   // ः visarga
  "\u094D": "",    // ् halant (virama) - removes inherent vowel
};

// Devanagari consonants
const DEVANAGARI_CONSONANTS: Record<string, string> = {
  "\u0915": "ka",   // क
  "\u0916": "kha",  // ख
  "\u0917": "ga",   // ग
  "\u0918": "gha",  // घ
  "\u0919": "nga",  // ङ
  "\u091A": "cha",  // च
  "\u091B": "chha", // छ
  "\u091C": "ja",   // ज
  "\u091D": "jha",  // झ
  "\u091E": "nya",  // ञ
  "\u091F": "ta",   // ट
  "\u0920": "tha",  // ठ
  "\u0921": "da",   // ड
  "\u0922": "dha",  // ढ
  "\u0923": "na",   // ण
  "\u0924": "ta",   // त
  "\u0925": "tha",  // थ
  "\u0926": "da",   // द
  "\u0927": "dha",  // ध
  "\u0928": "na",   // न
  "\u092A": "pa",   // प
  "\u092B": "pha",  // फ
  "\u092C": "ba",   // ब
  "\u092D": "bha",  // भ
  "\u092E": "ma",   // म
  "\u092F": "ya",   // य
  "\u0930": "ra",   // र
  "\u0932": "la",   // ल
  "\u0935": "va",   // व
  "\u0936": "sha",  // श
  "\u0937": "sha",  // ष
  "\u0938": "sa",   // स
  "\u0939": "ha",   // ह
  "\u0915\u094D\u0937": "ksha", // क्ष
  "\u091C\u094D\u091E": "gya",  // ज्ञ
  "\u0936\u094D\u0930": "shra", // श्र
  // Nukta-modified consonants
  "\u0915\u093C": "qa",   // क़
  "\u0916\u093C": "kha",  // ख़
  "\u0917\u093C": "ga",   // ग़
  "\u091C\u093C": "za",   // ज़
  "\u092B\u093C": "fa",   // फ़
  // Marathi-specific
  "\u0933": "la",   // ळ
};

// Telugu vowels and consonants
const TELUGU_VOWELS: Record<string, string> = {
  "\u0C05": "a",   // అ
  "\u0C06": "aa",  // ఆ
  "\u0C07": "i",   // ఇ
  "\u0C08": "ii",  // ఈ
  "\u0C09": "u",   // ఉ
  "\u0C0A": "oo",  // ఊ
  "\u0C0B": "ru",  // ఋ
  "\u0C0E": "e",   // ఎ
  "\u0C0F": "ee",  // ఏ
  "\u0C10": "ai",  // ఐ
  "\u0C12": "o",   // ఒ
  "\u0C13": "au",  // ఓ
  "\u0C14": "au",  // ఔ
  // Vowel signs
  "\u0C3E": "aa",  // ా
  "\u0C3F": "i",   // ి
  "\u0C40": "ii",  // ీ
  "\u0C41": "u",   // ు
  "\u0C42": "oo",  // ూ
  "\u0C46": "e",   // ె
  "\u0C47": "ee",  // ే
  "\u0C48": "ai",  // ై
  "\u0C4A": "o",   // ొ
  "\u0C4B": "au",  // ో
  "\u0C4C": "au",  // ౌ
  "\u0C4D": "",    // ్ virama
  "\u0C02": "n",   // ం anusvara
  "\u0C03": "h",   // ః visarga
};

// Telugu consonants
const TELUGU_CONSONANTS: Record<string, string> = {
  "\u0C15": "ka",   // క
  "\u0C16": "kha",  // ఖ
  "\u0C17": "ga",   // గ
  "\u0C18": "gha",  // ఘ
  "\u0C19": "nga",  // ఙ
  "\u0C1A": "cha",  // చ
  "\u0C1B": "chha", // ఛ
  "\u0C1C": "ja",   // జ
  "\u0C1D": "jha",  // ఝ
  "\u0C1E": "nya",  // ఞ
  "\u0C1F": "ta",   // ట
  "\u0C20": "tha",  // ఠ
  "\u0C21": "da",   // డ
  "\u0C22": "dha",  // ఢ
  "\u0C23": "na",   // ణ
  "\u0C24": "ta",   // త
  "\u0C25": "tha",  // థ
  "\u0C26": "da",   // ద
  "\u0C27": "dha",  // ధ
  "\u0C28": "na",   // న
  "\u0C2A": "pa",   // ప
  "\u0C2B": "pha",  // ఫ
  "\u0C2C": "ba",   // బ
  "\u0C2D": "bha",  // భ
  "\u0C2E": "ma",   // మ
  "\u0C2F": "ya",   // య
  "\u0C30": "ra",   // ర
  "\u0C32": "la",   // ల
  "\u0C35": "va",   // వ
  "\u0C36": "sha",  // శ
  "\u0C37": "sha",  // ష
  "\u0C38": "sa",   // స
  "\u0C39": "ha",   // హ
  "\u0C15\u0C4D\u0C37": "ksha", // క్ష
  "\u0C1C\u0C4D\u0C1E": "gya",  // జ్ఞ
};

// Gurmukhi (Punjabi) vowels and consonants
const GURMUKHI_VOWELS: Record<string, string> = {
  "\u0A05": "a",   // ਅ
  "\u0A06": "aa",  // ਆ
  "\u0A07": "i",   // ਇ
  "\u0A08": "ii",  // ਈ
  "\u0A09": "u",   // ਉ
  "\u0A0A": "oo",  // ਊ
  "\u0A0F": "e",   // ਏ
  "\u0A10": "ai",  // ਐ
  "\u0A13": "o",   // ਓ
  "\u0A14": "au",  // ਔ
  // Vowel signs
  "\u0A3E": "aa",  // ਾ
  "\u0A3F": "i",   // ਿ
  "\u0A40": "ii",  // ੀ
  "\u0A41": "u",   // ੁ
  "\u0A42": "oo",  // ੂ
  "\u0A47": "e",   // ੇ
  "\u0A48": "ai",  // ੈ
  "\u0A4B": "o",   // ੋ
  "\u0A4C": "au",  // ੌ
  "\u0A4D": "",    // ੍ virama equivalent
  "\u0A02": "n",   // ਂ bindi/anusvara
  "\u0A03": "h",   // ਃ visarga
};

// Gurmukhi consonants
const GURMUKHI_CONSONANTS: Record<string, string> = {
  "\u0A15": "ka",   // ਕ
  "\u0A16": "kha",  // ਖ
  "\u0A17": "ga",   // ਗ
  "\u0A18": "gha",  // ਘ
  "\u0A19": "nga",  // ਙ
  "\u0A1A": "cha",  // ਚ
  "\u0A1B": "chha", // ਛ
  "\u0A1C": "ja",   // ਜ
  "\u0A1D": "jha",  // ਝ
  "\u0A1E": "nya",  // ਞ
  "\u0A1F": "ta",   // ਟ
  "\u0A20": "tha",  // ਠ
  "\u0A21": "da",   // ਡ
  "\u0A22": "dha",  // ਢ
  "\u0A23": "na",   // ਣ
  "\u0A24": "ta",   // ਤ
  "\u0A25": "tha",  // ਥ
  "\u0A26": "da",   // ਦ
  "\u0A27": "dha",  // ਧ
  "\u0A28": "na",   // ਨ
  "\u0A2A": "pa",   // ਪ
  "\u0A2B": "pha",  // ਫ
  "\u0A2C": "ba",   // ਬ
  "\u0A2D": "bha",  // ਭ
  "\u0A2E": "ma",   // ਮ
  "\u0A2F": "ya",   // ਯ
  "\u0A30": "ra",   // ਰ
  "\u0A32": "la",   // ਲ
  "\u0A35": "va",   // ਵ
  "\u0A38": "sa",   // ਸ
  "\u0A39": "ha",   // ਹ
  // Nukta-modified
  "\u0A15\u0A3C": "qa",   // ਕ਼
  "\u0A16\u0A3C": "kha",  // ਖ਼
  "\u0A17\u0A3C": "ga",   // ਗ਼
  "\u0A1C\u0A3C": "za",   // ਜ਼
  "\u0A2B\u0A3C": "fa",   // ਫ਼
};

// Gujarati vowels and consonants
const GUJARATI_VOWELS: Record<string, string> = {
  "\u0A85": "a",   // અ
  "\u0A86": "aa",  // આ
  "\u0A87": "i",   // ઇ
  "\u0A88": "ii",  // ઈ
  "\u0A89": "u",   // ઉ
  "\u0A8A": "oo",  // ઊ
  "\u0A8F": "e",   // એ
  "\u0A90": "ai",  // ઐ
  "\u0A93": "o",   // ઓ
  "\u0A94": "au",  // ઔ
  // Vowel signs
  "\u0ABE": "aa",  // ા
  "\u0ABF": "i",   // િ
  "\u0AC0": "ii",  // ી
  "\u0AC1": "u",   // ુ
  "\u0AC2": "oo",  // ૂ
  "\u0AC7": "e",   // ે
  "\u0AC8": "ai",  // ૈ
  "\u0ACB": "o",   // ો
  "\u0ACC": "au",  // ૌ
  "\u0ACD": "",    // ્ virama
  "\u0A82": "n",   // ં anusvara
  "\u0A83": "h",   // ઃ visarga
};

// Gujarati consonants
const GUJARATI_CONSONANTS: Record<string, string> = {
  "\u0A95": "ka",   // ક
  "\u0A96": "kha",  // ખ
  "\u0A97": "ga",   // ગ
  "\u0A98": "gha",  // ઘ
  "\u0A99": "nga",  // ઙ
  "\u0A9A": "cha",  // ચ
  "\u0A9B": "chha", // છ
  "\u0A9C": "ja",   // જ
  "\u0A9D": "jha",  // ઝ
  "\u0A9E": "nya",  // ઞ
  "\u0A9F": "ta",   // ટ
  "\u0AA0": "tha",  // ઠ
  "\u0AA1": "da",   // ડ
  "\u0AA2": "dha",  // ઢ
  "\u0AA3": "na",   // ણ
  "\u0AA4": "ta",   // ત
  "\u0AA5": "tha",  // થ
  "\u0AA6": "da",   // દ
  "\u0AA7": "dha",  // ધ
  "\u0AA8": "na",   // ન
  "\u0AAB": "pa",   // પ
  "\u0AAC": "pha",  // ફ
  "\u0AAD": "ba",   // બ
  "\u0AAE": "bha",  // ભ
  "\u0AAF": "ma",   // મ
  "\u0AB0": "ya",   // ય
  "\u0AB1": "ra",   // ર
  "\u0AB2": "la",   // લ
  "\u0AB5": "va",   // વ
  "\u0AB6": "sha",  // શ
  "\u0AB7": "sha",  // ષ
  "\u0AB8": "sa",   // સ
  "\u0AB9": "ha",   // હ
  "\u0A95\u0ACD\u0AB7": "ksha", // ક્ષ
  "\u0A9C\u0ACD\u0A9E": "gya",  // જ્ઞ
};

// Tamil vowels and consonants
const TAMIL_VOWELS: Record<string, string> = {
  "\u0B85": "a",   // அ
  "\u0B86": "aa",  // ஆ
  "\u0B87": "i",   // இ
  "\u0B88": "ii",  // ஈ
  "\u0B89": "u",   // உ
  "\u0B8A": "oo",  // ஊ
  "\u0B8E": "e",   // எ
  "\u0B8F": "ee",  // ஏ
  "\u0B90": "ai",  // ஐ
  "\u0B92": "o",   // ஒ
  "\u0B93": "au",  // ஓ
  "\u0B94": "au",  // ஔ
  // Vowel signs
  "\u0BBE": "aa",  // ா
  "\u0BBF": "i",   // ி
  "\u0BC0": "ii",  // ீ
  "\u0BC1": "u",   // ு
  "\u0BC2": "oo",  // ூ
  "\u0BC6": "e",   // ெ
  "\u0BC7": "ee",  // ே
  "\u0BC8": "ai",  // ை
  "\u0BCA": "o",   // ொ
  "\u0BCB": "au",  // ோ
  "\u0BCC": "au",  // ௌ
  "\u0BCD": "",    // ் pulli (virama)
  "\u0B82": "n",   // ஂ anusvara approximation
  "\u0B83": "h",   // ஃ visarga approximation
};

// Tamil consonants
const TAMIL_CONSONANTS: Record<string, string> = {
  "\u0B95": "ka",   // க
  "\u0B95\u0BCD": "k",   // க்
  "\u0B9A": "sa",   // ச
  "\u0B9A\u0BCD": "s",   // ச்
  "\u0BA4": "ta",   // த
  "\u0BA4\u0BCD": "t",   // த்
  "\u0BAA": "pa",   // ப
    "\u0BAA\u0BCD": "p",   // ப்
    "\u0BB1": "ra",   // ற
    "\u0BB1\u0BCD": "r",   // ற்
    "\u0BA9": "na",   // ன
    "\u0BA9\u0BCD": "n",   // ன்
    "\u0BAE": "ma",   // ம
    "\u0BAE\u0BCD": "m",   // ம்
    "\u0BAF": "ya",   // ய
    "\u0BAF\u0BCD": "y",   // ய்
    "\u0BB0": "ra",   // ர
    "\u0BB0\u0BCD": "r",   // ர்
    "\u0BB2": "la",   // ல
    "\u0BB2\u0BCD": "l",   // ல்
    "\u0BB5": "va",   // வ
    "\u0BB5\u0BCD": "v",   // வ்
    "\u0BB4": "zha",  // ழ
    "\u0BB4\u0BCD": "zha", // ழ்
    "\u0BB3": "la",   // ள
    "\u0BB3\u0BCD": "l",   // ள்
    "\u0B99": "nga",  // ங
    "\u0B9E": "nya",  // ஞ
    "\u0BA3": "na",   // ண
    "\u0BA8": "na",   // ந
};

// Combined maps per language
const TRANSLITERATION_MAPS: Record<string, Record<string, string>> = {
  hi: { ...DEVANAGARI_VOWELS, ...DEVANAGARI_CONSONANTS },
  mr: { ...DEVANAGARI_VOWELS, ...DEVANAGARI_CONSONANTS },
  te: { ...TELUGU_VOWELS, ...TELUGU_CONSONANTS },
  pa: { ...GURMUKHI_VOWELS, ...GURMUKHI_CONSONANTS },
  gu: { ...GUJARATI_VOWELS, ...GUJARATI_CONSONANTS },
  ta: { ...TAMIL_VOWELS, ...TAMIL_CONSONANTS },
};

/**
 * Transliterates text from an Indian language script to English phonetic approximation.
 * Handles multi-character consonants (like क्ष, ज्ञ, શ્ર) by checking longer matches first.
 */
export function transliterateToEnglish(text: string, langCode: string): string {
  if (langCode === "en") return text;

  const map = TRANSLITERATION_MAPS[langCode];
  if (!map) return text;

  // Sort keys by length descending so multi-char matches (e.g. क्ष) are tried before single chars
  const sortedKeys = Object.keys(map).sort((a, b) => b.length - a.length);

  let result = "";
  let i = 0;

  while (i < text.length) {
    let matched = false;

    // Try longest match first
    for (const key of sortedKeys) {
      if (text.startsWith(key, i)) {
        result += map[key];
        i += key.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Keep unrecognized characters as-is (spaces, punctuation, numbers, English letters)
      result += text[i];
      i++;
    }
  }

  return result;
}

/**
 * Detects whether a string contains non-Latin (Indian script) characters.
 */
export function containsIndianScript(text: string): boolean {
  const indianScriptRegex = /[\u0900-\u097F\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F]/;
  return indianScriptRegex.test(text);
}