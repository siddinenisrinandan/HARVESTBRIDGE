import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  LogOut,
  Sprout,
  ShoppingCart,
  Sparkles,
  Globe,
  Bell,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { HarvestLogo } from "./HarvestLogo";
import { ThemeToggle } from "./ThemeToggle";
import { SpeakerButton } from "./SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGES, TRANSLATIONS } from "@/lib/translations";
import { LanguageCode } from "@/types/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface NavbarProps {
  onOpenVoiceAssistant?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenVoiceAssistant }) => {
  const { currentUser, role, switchRole, logout, language, setLanguage } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboard = location.pathname === "/dashboard";
  const isProfile = location.pathname === "/profile";
  const isAdminPage = location.pathname === "/admin";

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
      default: return "en-IN";
    }
  })();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-900/10 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Logo & Main Nav Tabs */}
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2">
            <HarvestLogo variant="dark" />
          </Link>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/70 p-1 rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60">
            <Link
              to="/dashboard"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                isDashboard
                  ? "bg-[#1E5E3A] text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/profile"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                isProfile
                  ? "bg-[#1E5E3A] text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded-md bg-white/20 text-white">
                {role === "farmer" ? "Farmer" : "Buyer"}
              </span>
            </Link>

            <Link
              to="/admin"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                isAdminPage
                  ? "bg-[#1E5E3A] text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>

        {/* Center / Right: Role Toggle & AI Voice Helper & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Role Switcher (Farmer vs Buyer) */}
          <div className="flex items-center bg-emerald-50 dark:bg-zinc-800/80 p-1 rounded-2xl border border-emerald-200/60 dark:border-zinc-700/80">
            <button
              type="button"
              onClick={() => switchRole("farmer")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                role === "farmer"
                  ? "bg-[#1E5E3A] text-white shadow-2xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
              title="Switch to Farmer View"
            >
              <Sprout className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Farmer</span>
            </button>

            <button
              type="button"
              onClick={() => switchRole("buyer")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                role === "buyer"
                  ? "bg-[#1E5E3A] text-white shadow-2xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
              title="Switch to Buyer View"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Buyer</span>
            </button>
          </div>

          {/* AI Voice Assistant Trigger Button */}
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={onOpenVoiceAssistant}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-xs hover:shadow-emerald-500/20 active:scale-95 transition-all"
              title="AI Voice Navigation in Native Language"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
              <span className="hidden md:inline">Krishi AI Voice</span>
              <SpeakerButton
                text="Krishi AI Voice Navigation Assistant. Click to listen or get voice guidance."
                lang={speechLang}
                size="sm"
                className="text-white hover:text-white"
              />
            </button>
          )}

          {/* Language Selector */}
          <div className="hidden sm:flex items-center">
            <Select
              value={language}
              onValueChange={(val) => setLanguage(val as LanguageCode)}
            >
              <SelectTrigger className="h-8 text-xs font-semibold px-2 py-1 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-lg shadow-2xs">
                <Globe className="w-3 h-3 mr-1 text-zinc-400" />
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-xl">
                {LANGUAGES.map((lang) => (
                  <SelectItem
                    key={lang.code}
                    value={lang.code}
                    className="text-xs py-1.5 cursor-pointer"
                  >
                    <span className="font-medium">{lang.label}</span>
                    <span className="ml-1 text-zinc-400">({lang.nativeLabel})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ThemeToggle />

          {/* User Profile Mini Badge & Logout */}
          <div className="flex items-center gap-1 pl-1 border-l border-zinc-200 dark:border-zinc-800">
            <Link
              to="/profile"
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="View Profile"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center border border-emerald-300/40">
                {currentUser?.name ? currentUser.name.charAt(0) : "S"}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 leading-none">
                  {currentUser?.name || "Sreenandan S"}
                </p>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 capitalize leading-tight mt-0.5">
                  {role} &bull; {currentUser?.farmerDetails?.district || "Mandya"}
                </p>
              </div>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="w-8 h-8 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar for Quick Access */}
      <div className="md:hidden flex items-center justify-around border-t border-zinc-200 dark:border-zinc-800 py-2 px-3 bg-white dark:bg-zinc-900 text-xs">
        <Link
          to="/dashboard"
          className={`flex flex-col items-center gap-0.5 py-1 px-4 rounded-xl font-bold ${
            isDashboard
              ? "text-[#1E5E3A] dark:text-emerald-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={onOpenVoiceAssistant}
          className="flex flex-col items-center gap-0.5 py-1 px-4 rounded-xl font-bold text-emerald-600 dark:text-emerald-400"
        >
          <Sparkles className="w-4 h-4" />
          <span>Krishi AI</span>
        </button>

        <Link
          to="/profile"
          className={`flex flex-col items-center gap-0.5 py-1 px-4 rounded-xl font-bold ${
            isProfile
              ? "text-[#1E5E3A] dark:text-emerald-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profile</span>
        </Link>

        <Link
          to="/admin"
          className={`flex flex-col items-center gap-0.5 py-1 px-4 rounded-xl font-bold ${
            isAdminPage
              ? "text-[#1E5E3A] dark:text-emerald-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Admin</span>
        </Link>
      </div>
    </header>
  );
};
