import React from "react";
import { ShieldCheck, Globe, Sparkles } from "lucide-react";
import { HarvestLogo } from "@/components/harvest-bridge/HarvestLogo";
import { ThemeToggle } from "@/components/harvest-bridge/ThemeToggle";
import { GoogleSignInCard } from "@/components/harvest-bridge/GoogleSignInCard";
import { LANGUAGES, TRANSLATIONS } from "@/lib/translations";
import { useAuth } from "@/context/AuthContext";
import { LanguageCode } from "@/types/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Index = () => {
  const { language, setLanguage } = useAuth();

  // languages without hand-written text fall back to English (the page translator then translates it)
  const t = (TRANSLATIONS[language] ?? TRANSLATIONS.en)!;

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f8faf8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors duration-200">
      {/* ================= LEFT SIDE: Forest Green Hero Banner ================= */}
      <div className="lg:w-[46%] xl:w-[44%] relative bg-[#1B5E38] dark:bg-[#113a24] text-white flex flex-col justify-between px-5 pt-5 pb-6 sm:p-12 lg:p-16 overflow-hidden">
        {/* Subtle patterned field lines & ambient glow */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="agri-grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#agri-grid)" />
          </svg>
        </div>
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Brand Logo */}
        <div className="relative z-10">
          <HarvestLogo variant="hero" />
        </div>

        {/* Hero Central Messaging */}
        <div className="relative z-10 mt-4 mb-0 sm:my-12 lg:my-0 space-y-3 sm:space-y-6 max-w-lg">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {t.heroHeadline1}
            </h1>
            <h1 className="text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white/95 leading-tight">
              {t.heroHeadline2}
            </h1>
          </div>

          <p className="text-emerald-100/90 text-sm sm:text-lg leading-relaxed font-normal">
            {t.heroSubtext}
          </p>

          {/* Key Trust Highlights */}
          <div className="hidden sm:grid pt-4 grid-cols-2 gap-3 text-xs sm:text-sm text-emerald-100/80">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3.5 py-2 rounded-xl border border-white/10">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Direct Farm-to-Buyer</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3.5 py-2 rounded-xl border border-white/10">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Fair & Transparent Rates</span>
            </div>
          </div>
        </div>

        {/* Bottom Tagline */}
        <div className="hidden sm:block relative z-10 pt-4 border-t border-emerald-500/30 text-xs sm:text-sm text-emerald-200/90 font-medium">
          {t.footerQuote}
        </div>
      </div>

      {/* ================= RIGHT SIDE: Auth Card & Controls ================= */}
      <div className="flex-1 flex flex-col lg:min-h-screen bg-[#F9FAF9] dark:bg-zinc-950 px-4 sm:px-8 py-5 sm:py-8 lg:py-10 overflow-y-auto">
        {/* Top Utility Header: Language Select & Dark/Light Toggle */}
        <div className="w-full max-w-[480px] mx-auto flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-medium flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-zinc-400" />
              {t.chooseLanguage}
            </span>
            <Select
              value={language}
              onValueChange={(val) => setLanguage(val as LanguageCode)}
            >
              <SelectTrigger className="h-8 text-xs font-semibold px-2.5 py-1 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-lg shadow-2xs hover:bg-zinc-50 dark:hover:bg-zinc-800/80">
                <SelectValue placeholder="English" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-xl">
                {LANGUAGES.map((lang) => (
                  <SelectItem
                    key={lang.code}
                    value={lang.code}
                    className="text-xs py-2 cursor-pointer"
                  >
                    <span className="font-medium">{lang.label}</span>
                    <span className="ml-2 text-zinc-400">
                      ({lang.nativeLabel})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        {/* Real sign-in: Continue with Google (Firebase), verified by our backend */}
        <GoogleSignInCard />

        {/* Small bottom footer note for mobile/small viewports */}
        <div className="w-full max-w-[480px] mx-auto text-center mt-6 text-xs text-zinc-400 dark:text-zinc-500">
          HarvestBridge &copy; {new Date().getFullYear()} &bull; Agri-Marketplace Platform
        </div>
      </div>

    </div>
  );
};

export default Index;
