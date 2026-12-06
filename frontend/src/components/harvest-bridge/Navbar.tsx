import React, { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, User, LogOut, Sparkles, Globe } from "lucide-react";
import { HarvestLogo } from "./HarvestLogo";
import { ThemeToggle } from "./ThemeToggle";
import { SpeakerButton } from "./SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGES } from "@/lib/translations";
import { LanguageCode } from "@/types/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface NavbarProps {
  onOpenVoiceAssistant?: () => void;
}

/**
 * Mobile-first navigation.
 *  - Phones: slim top bar (logo, language, logout) + a fixed bottom tab bar
 *    (Home, Krishi AI, Profile) within thumb reach.
 *  - Tablets/desktop (md+): full top bar with tabs, voice button, theme and profile.
 */
export const Navbar: React.FC<NavbarProps> = ({ onOpenVoiceAssistant }) => {
  const { currentUser, role, logout, language, setLanguage } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboard = location.pathname === "/dashboard";
  const isProfile = location.pathname === "/profile";

  // Reserve space at the bottom of the page for the fixed mobile tab bar.
  useEffect(() => {
    document.body.classList.add("has-bottom-nav");
    return () => document.body.classList.remove("has-bottom-nav");
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const speechLang = (() => {
    switch (language) {
      case "hi": return "hi-IN";
      case "te": return "te-IN";
      case "pa": return "pa-IN";
      case "mr": return "mr-IN";
      case "gu": return "gu-IN";
      case "ta": return "ta-IN";
      case "kn": return "kn-IN";
      case "ml": return "ml-IN";
      case "bn": return "bn-IN";
      case "or": return "or-IN";
      default: return "en-IN";
    }
  })();

  const tabClass = (active: boolean) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
      active
        ? "bg-[#1E5E3A] text-white shadow-xs"
        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
    }`;

  const bottomTabClass = (active: boolean) =>
    `flex-1 flex flex-col items-center justify-center gap-1 min-h-[56px] rounded-2xl text-[11px] font-bold transition-colors ${
      active ? "text-[#1E5E3A] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40" : "text-zinc-500 dark:text-zinc-400"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-emerald-900/10 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-2">
          {/* Left: logo + (desktop) tabs */}
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/dashboard" className="flex items-center gap-2 min-w-0 shrink" aria-label="HarvestBridge home">
              <HarvestLogo variant="dark" />
            </Link>

            <nav className="hidden md:flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/70 p-1 rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60">
              <Link to="/dashboard" className={tabClass(isDashboard)}>
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <Link to="/profile" className={tabClass(isProfile)}>
                <User className="w-4 h-4" />
                <span>Profile</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 rounded-md bg-white/20">
                  {role === "farmer" ? "Farmer" : "Buyer"}
                </span>
              </Link>
            </nav>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {onOpenVoiceAssistant && (
              // two sibling buttons (a button may not contain another button)
              <div className="hidden md:flex items-center rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs">
                <button
                  type="button"
                  onClick={onOpenVoiceAssistant}
                  className="flex items-center gap-1.5 pl-3 pr-1.5 py-2 rounded-l-xl hover:bg-white/10 text-xs font-bold active:scale-95 transition-all"
                  title="AI Voice Navigation in Native Language"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  <span>Krishi AI Voice</span>
                </button>
                <SpeakerButton
                  text="Krishi AI Voice Navigation Assistant. Click to listen or get voice guidance."
                  lang={speechLang}
                  size="sm"
                  className="mr-1.5 text-white hover:text-white"
                />
              </div>
            )}

            {/* Language: shown on every screen size — many users need it most on phones */}
            <Select value={language} onValueChange={(val) => setLanguage(val as LanguageCode)}>
              <SelectTrigger
                translate="no"
                aria-label="Language"
                className="h-10 w-[6.75rem] sm:w-auto max-[359px]:w-auto max-[359px]:[&>span]:hidden text-xs font-semibold px-2.5 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl [&>span]:truncate"
              >
                <Globe className="w-3.5 h-3.5 mr-1 text-zinc-400 shrink-0" />
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent translate="no" className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-xl">
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code} className="text-sm py-2.5 cursor-pointer">
                    <span className="font-medium">{lang.label}</span>
                    <span className="ml-1 text-zinc-400">({lang.nativeLabel})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            {/* Profile badge (desktop) */}
            <Link
              to="/profile"
              className="hidden md:flex items-center gap-2 p-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="View Profile"
            >
              <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-sm flex items-center justify-center border border-emerald-300/40">
                {currentUser?.name ? currentUser.name.charAt(0) : "S"}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 leading-none">{currentUser?.name}</p>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 capitalize leading-tight mt-0.5">{role}</p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar (fixed, thumb-reachable) */}
      <nav
        aria-label="Main"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-stretch gap-1 max-w-md mx-auto">
          <Link to="/dashboard" className={bottomTabClass(isDashboard)}>
            <LayoutDashboard className="w-5 h-5" />
            <span>{role === "buyer" ? "Market" : "Home"}</span>
          </Link>
          {onOpenVoiceAssistant && (
            <button type="button" onClick={onOpenVoiceAssistant} className={bottomTabClass(false) + " text-emerald-700 dark:text-emerald-400"}>
              <span className="w-9 h-9 -mt-0.5 rounded-full bg-gradient-to-tr from-[#1E5E3A] to-emerald-500 text-white flex items-center justify-center shadow-md">
                <Sparkles className="w-5 h-5" />
              </span>
              <span>Krishi AI</span>
            </button>
          )}
          <Link to="/profile" className={bottomTabClass(isProfile)}>
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>
    </>
  );
};
