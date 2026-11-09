import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  Wheat,
  TrendingUp,
  User,
  ShieldCheck,
  Mic,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { transliterateToEnglish, containsIndianScript } from "@/lib/transliteration";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface AiVoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSellModal?: () => void;
}

export const AiVoiceAssistant: React.FC<AiVoiceAssistantProps> = ({
  isOpen,
  onClose,
  onOpenSellModal,
}) => {
  const { language, currentUser, role } = useAuth();
  const navigate = useNavigate();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentSpeechText, setCurrentSpeechText] = useState<string>("");

  // Native multilingual prompts for Krishi AI
  const PROMPTS: Record<string, {
    greeting: string;
    sellGoodsAction: string;
    sellGoodsAudio: string;
    mandiRatesAction: string;
    mandiRatesAudio: string;
    buyerQuestAction: string;
    buyerQuestAudio: string;
    profileAction: string;
    profileAudio: string;
  }> = {
    en: {
      greeting: "Hello Farmer Sreenandan! I am Krishi AI, your personal farm voice guide. How can I help you today?",
      sellGoodsAction: "List Harvest to Sell",
      sellGoodsAudio: "Opening Sell Goods form. Select your crop boxes, enter bag count and upload photos with camera to send to buyers.",
      mandiRatesAction: "Check Today's Mandi Rates",
      mandiRatesAudio: "Today Basmati Rice is trading at 4,720 rupees per quintal. Sharbati Wheat is up 3.5% at 2,890 rupees per quintal in Indore Mandi.",
      buyerQuestAction: "Check Buyer Orders & SMS",
      buyerQuestAudio: "You have 3 active buyer inquiries on your Sona Masoori Rice listing. SMS alerts are active for new buyer orders.",
      profileAction: "Open Farm Profile",
      profileAudio: "Navigating to your Farm Profile. Your Kisan ID and 8.5 acres land details are verified.",
    },
    hi: {
      greeting: "नमस्ते किसान श्रीनंदन जी! मैं कृषि एआई हूँ, आपकी आवाज़ सहायिका। मैं आपकी क्या मदद करूँ?",
      sellGoodsAction: "फसल बेचने के लिए फॉर्म खोलें",
      sellGoodsAudio: "फसल बेचने का फॉर्म खोला जा रहा है। अपनी फसल चुनें, बोरी की संख्या दर्ज करें और कैमरे से फोटो अपलोड करें।",
      mandiRatesAction: "आज का मंडी भाव सुनें",
      mandiRatesAudio: "आज बासमती धान करनाल मंडी में 4,720 रुपये प्रति क्विंटल है। शरबती गेहूं इंदौर मंडी में 2,890 रुपये पर बिक रहा है।",
      buyerQuestAction: "खरीदार पूछताछ और एसएमएस",
      buyerQuestAudio: "आपकी सोना मसूरी चावल की खेप पर 3 खरीदारों ने रुचि दिखाई है। नया ऑर्डर आने पर एसएमएस भेजा जाएगा।",
      profileAction: "किसान प्रोफाइल देखें",
      profileAudio: "आपकी किसान प्रोफाइल खोली जा रही है। आपका किसान क्रेडिट कार्ड और ज़मीन का विवरण सत्यापित है।",
    },
    te: {
      greeting: "నమస్కారం రైతు శ్రీనందన్ గారు! నేను కృషి AI వాయిస్ సహాయకుడిని. మీకు ఎలా సహాయపడగలను?",
      sellGoodsAction: "పంట విక్రయ ఫారమ్ తెరవండి",
      sellGoodsAudio: "పంట అమ్మకపు ఫారం తెరవబడుతోంది. మీ పంటను ఎంచుకోండి, సంచుల సంఖ్యను నమోదు చేయండి మరియు కెమెరాతో ఫోటో తీయండి.",
      mandiRatesAction: "ఈరోజు మార్కెట్ ధరలు",
      mandiRatesAudio: "ఈరోజు సోనా మసూరి ధాన్యం క్వింటాలుకు 3,450 రూపాయలు పలికింది. టైగర్ రొయ్యలు క్వింటాలుకు 38,500 రూపాయలు ఉన్నాయి.",
      buyerQuestAction: "కొనుగోలుదారు ఆర్డర్‌లు & SMS",
      buyerQuestAudio: "మీ పంట లిస్టింగ్‌కు కొనుగోలుదారుల నుండి విచారణలు వచ్చాయి. కొత్త ఆర్డర్ వచ్చినప్పుడు SMS వస్తుంది.",
      profileAction: "రైతు ప్రొఫైల్ చూడండి",
      profileAudio: "మీ రైతు ప్రొఫైల్ తెరవబడుతోంది. మీ కిసాన్ గుర్తింపు వివరాలు ధృవీకరించబడ్డాయి.",
    },
    pa: {
      greeting: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਸ਼੍ਰੀਨੰਦਨ ਜੀ! ਮੈਂ ਕ੍ਰਿਸ਼ੀ ਏਆਈ ਵੌਇਸ ਗਾਈਡ ਹਾਂ। ਮੈਂ ਤੁਹਾਡੀ ਕੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
      sellGoodsAction: "ਫਸਲ ਵੇਚਣ ਲਈ ਫਾਰਮ ਖੋਲ੍ਹੋ",
      sellGoodsAudio: "ਫਸਲ ਵੇਚਣ ਦਾ ਫਾਰਮ ਖੁੱਲ੍ਹ ਰਿਹਾ ਹੈ। ਆਪਣੀ ਫਸਲ ਚੁਣੋ, ਬੋਰੀਆਂ ਦੀ ਗਿਣਤੀ ਦਰਜ ਕਰੋ ਅਤੇ ਕੈਮਰੇ ਨਾਲ ਫੋਟੋ ਲਓ।",
      mandiRatesAction: "ਅੱਜ ਦਾ ਮੰਡੀ ਰੇਟ",
      mandiRatesAudio: "ਖੰਨਾ ਮੰਡੀ ਵਿੱਚ ਕਣਕ 2,380 ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਵਿਕ ਰਹੀ ਹੈ। ਬਾਸਮਤੀ ਚੌਲ 4,720 ਰੁਪਏ 'ਤੇ ਚੱਲ ਰਿਹਾ ਹੈ।",
      buyerQuestAction: "ਖਰੀਦਦਾਰ ਪੁੱਛਗਿੱਛ ਅਤੇ ਐਸਐਮਐਸ",
      buyerQuestAudio: "ਤੁਹਾਡੀ ਫਸਲ 'ਤੇ ਖਰੀਦਦਾਰਾਂ ਨੇ ਰੁਚੀ ਦਿਖਾਈ ਹੈ। ਜਦੋਂ ਵੀ ਕੋਈ ਨਵਾਂ ਖਰੀਦਦਾਰ ਆਰਡਰ ਦੇਵੇਗਾ, ਐਸਐਮਐਸ ਆਵੇਗਾ।",
      profileAction: "ਕਿਸਾਨ ਪ੍ਰੋਫਾਈਲ ਵੇਖੋ",
      profileAudio: "ਤੁਹਾਡੀ ਕਿਸਾਨ ਪ੍ਰੋਫਾਈਲ ਖੋਲ੍ਹੀ ਜਾ ਰਹੀ ਹੈ।",
    },
    mr: {
      greeting: "नमस्कार शेतकरी श्रीनंदन जी! मी कृषी AI आवाज सहाय्यक आहे. मी आपल्याला कशी मदत करू?",
      sellGoodsAction: "माल विकण्यासाठी फॉर्म उघडा",
      sellGoodsAudio: "माल विक्रीचा फॉर्म उघडत आहे. आपले पीक निवडा, पोत्यांची संख्या टाका आणि कॅमेऱ्याने फोटो घ्या.",
      mandiRatesAction: "आजचे बाजारभाव",
      mandiRatesAudio: "आज वाशी मार्केटमध्ये हापूस आंबा 7,400 रुपये प्रति क्विंटल आहे आणि लासलगावमध्ये कांदा 2,180 रुपये आहे.",
      buyerQuestAction: "खरेदीदार चौकशी आणि एसएमएस",
      buyerQuestAudio: "आपल्या पिकावर खरेदीदारांनी विचारणा केली आहे. नवीन ऑर्डर येताच एसएमएस मिळेल.",
      profileAction: "शेतकरी प्रोफाइल पहा",
      profileAudio: "आपली शेतकरी प्रोफाइल उघडत आहे.",
    },
    gu: {
      greeting: "નમસ્તે ખેડૂત શ્રીનંદન જી! હું કૃષિ AI વોઇસ સહાયક છું. હું તમને કેવી રીતે મદદ કરી શકું?",
      sellGoodsAction: "પાક વેચવા માટે ફોર્મ ખોલો",
      sellGoodsAudio: "પાક વેચાણ ફોર્મ ખુલી રહ્યું છે. તમારો પાક પસંદ કરો, બોરીઓની સંખ્યા દાખલ કરો અને ફોટો લો.",
      mandiRatesAction: "આજના બજાર ભાવ",
      mandiRatesAudio: "આજના ઘઉં અને ચોખાના બજાર ભાવ અપડેટ થયેલ છે.",
      buyerQuestAction: "ખરીદદાર ઓર્ડર અને એસએમએસ",
      buyerQuestAudio: "તમારા પાક પર ખરીદદારોની પૂછપરછ આવી છે.",
      profileAction: "ખેડૂત પ્રોફાઇલ જુઓ",
      profileAudio: "તમારી પ્રોફાઇલ ખુલી રહી છે.",
    },
    ta: {
      greeting: "வணக்கம் விவசாயி ஸ்ரீநந்தன் அவர்களே! நான் கிருஷி AI குரல் வழிகாட்டி. நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?",
      sellGoodsAction: "பயிர் விற்க படிவத்தை திறக்கவும்",
      sellGoodsAudio: "பயிர் விற்பனை படிவம் திறக்கப்படுகிறது. பயிரைத் தேர்ந்தெடுத்து மூட்டை எண்ணிக்கையை உள்ளிடவும்.",
      mandiRatesAction: "இன்றைய சந்தை விலை நிலவரம்",
      mandiRatesAudio: "இன்றைய சந்தை விலை விவரங்கள் புதுப்பிக்கப்பட்டுள்ளன.",
      buyerQuestAction: "வாங்குபவர் ஆர்டர்கள் & எஸ்எம்எஸ்",
      buyerQuestAudio: "உங்கள் பயிர் பட்டியலுக்கு வாங்குபவர்கள் விருப்பம் தெரிவித்துள்ளனர்.",
      profileAction: "விவசாயி சுயவிவரம்",
      profileAudio: "விவசாயி சுயவிவரப் பக்கம் திறக்கப்படுகிறது.",
    },
  };

  const currentPrompts = PROMPTS[language] || PROMPTS.en;

  // Speech synthesis function with transliteration
  const speakText = (text: string) => {
    if (!("speechSynthesis" in window)) {
      toast.info(text);
      return;
    }

    window.speechSynthesis.cancel();
    setCurrentSpeechText(text);

    let speakContent = text;
    let speakLang = "en-IN";

    const baseLang = language.split("-")[0];
    const isIndian = ["hi", "te", "pa", "mr", "gu", "ta"].includes(baseLang);

    if (isIndian && containsIndianScript(text)) {
      const voices = window.speechSynthesis.getVoices();
      const hasNative = voices.some((v) => v.lang.startsWith(baseLang));
      if (hasNative) {
        speakContent = text;
        speakLang = `${baseLang}-IN`;
      } else {
        speakContent = transliterateToEnglish(text, baseLang);
        speakLang = "en-IN";
      }
    } else {
      speakLang = "en-IN";
    }

    const utterance = new SpeechSynthesisUtterance(speakContent);
    utterance.lang = speakLang;
    utterance.rate = 0.88;
    utterance.pitch = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  // Speak greeting when assistant is opened
  useEffect(() => {
    if (isOpen) {
      speakText(currentPrompts.greeting);
    } else {
      stopSpeaking();
    }
  }, [isOpen, language]);

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm sm:max-w-md bg-white dark:bg-zinc-900 border-2 border-emerald-500/80 rounded-3xl shadow-2xl p-5 backdrop-blur-xl animate-in slide-in-from-bottom-5 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1E5E3A] to-emerald-500 text-white flex items-center justify-center shadow-md">
            <Mic className="w-5 h-5 text-white animate-pulse" />
            {isSpeaking && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 ring-2 ring-white animate-ping" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                Krishi AI Voice Sahayak
              </h3>
              <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                AI Native
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Voice navigation in your chosen language
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {isSpeaking ? (
            <button
              type="button"
              onClick={stopSpeaking}
              className="p-1.5 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
              title="Stop Speaking"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => speakText(currentPrompts.greeting)}
              className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              title="Replay Voice"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI Speech Bubble & Animated Soundwave */}
      <div className="my-3.5 p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-300">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>AI Voice Output:</span>
          </span>
          {isSpeaking && (
            <div className="flex items-center gap-0.5">
              <span className="w-1 h-3 bg-emerald-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1 h-4 bg-emerald-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1 h-2 bg-emerald-600 rounded-full animate-bounce" />
            </div>
          )}
        </div>
        <p className="text-xs text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
          "{currentSpeechText || currentPrompts.greeting}"
        </p>
      </div>

      {/* Quick Voice Navigation Actions */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          Click to Navigate with Voice:
        </p>

        {/* 1. Sell Goods */}
        <button
          type="button"
          onClick={() => {
            speakText(currentPrompts.sellGoodsAudio);
            if (onOpenSellModal) {
              onOpenSellModal();
            }
          }}
          className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-left transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
              <Wheat className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {currentPrompts.sellGoodsAction}
              </p>
              <p className="text-[10px] text-zinc-500">Box selection &bull; Bag count &bull; Camera</p>
            </div>
          </div>
          <Volume2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
        </button>

        {/* 2. Mandi Rates */}
        <button
          type="button"
          onClick={() => {
            speakText(currentPrompts.mandiRatesAudio);
            navigate("/dashboard");
          }}
          className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-left transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold text-xs">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {currentPrompts.mandiRatesAction}
              </p>
              <p className="text-[10px] text-zinc-500">Rice, Wheat, Seafood & Fruits rates</p>
            </div>
          </div>
          <Volume2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
        </button>

        {/* 3. Buyer Quests & SMS */}
        <button
          type="button"
          onClick={() => {
            speakText(currentPrompts.buyerQuestAudio);
            navigate("/dashboard");
          }}
          className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-left transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {currentPrompts.buyerQuestAction}
              </p>
              <p className="text-[10px] text-zinc-500">Active inquiries & mobile SMS alerts</p>
            </div>
          </div>
          <Volume2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
        </button>

        {/* 4. Farm Profile */}
        <button
          type="button"
          onClick={() => {
            speakText(currentPrompts.profileAudio);
            navigate("/profile");
          }}
          className="w-full p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-left transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {currentPrompts.profileAction}
              </p>
              <p className="text-[10px] text-zinc-500">Kisan ID &bull; Land size &bull; Bank accounts</p>
            </div>
          </div>
          <Volume2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
        </button>
      </div>

      <div className="mt-3 text-center text-[10px] text-zinc-400">
        AI Voice supports Hindi, Telugu, Punjabi, Marathi, Gujarati, Tamil & English.
      </div>
    </div>
  );
};
