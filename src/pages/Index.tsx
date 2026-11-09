import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Smartphone,
  Eye,
  EyeOff,
  ArrowRight,
  User,
  Lock,
  Check,
  X,
  ShieldCheck,
  ChevronDown,
  Globe,
  Sparkles,
  Wheat,
} from "lucide-react";
import { HarvestLogo } from "@/components/harvest-bridge/HarvestLogo";
import { ThemeToggle } from "@/components/harvest-bridge/ThemeToggle";
import { OtpVerificationDialog } from "@/components/harvest-bridge/OtpVerificationDialog";
import { AuthSuccessDialog } from "@/components/harvest-bridge/AuthSuccessDialog";
import { SpeakerButton } from "@/components/harvest-bridge/SpeakerButton";
import { LANGUAGES, TRANSLATIONS } from "@/lib/translations";
import { useAuth } from "@/context/AuthContext";
import {
  AuthMode,
  LoginMethod,
  UserRole,
  LanguageCode,
} from "@/types/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const Index = () => {
  const navigate = useNavigate();
  const { login: authLogin, language, setLanguage } = useAuth();

  // Navigation / mode state
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("email");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("ssreenandan200@gmail.com");
  const [loginPassword, setLoginPassword] = useState("1234");
  const [loginPhone, setLoginPhone] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [registerRole, setRegisterRole] = useState<UserRole>("farmer");
  const [registerName, setRegisterName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirmPassword, setShowRegisterConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Dialog states
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [otpTargetPhone, setOtpTargetPhone] = useState("");
  const [otpPurpose, setOtpPurpose] = useState<"login" | "register">("login");
  const [successData, setSuccessData] = useState<{
    fullName?: string;
    role: "farmer" | "buyer";
    identifier: string;
    type: "login" | "register";
  } | null>(null);

  const t = TRANSLATIONS[language];

  // Language code for speech synthesis (map to BCP-47)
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

  // Validation helpers
  const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhone = (phone: string) =>
    /^\d{10}$/.test(phone.replace(/\D/g, ""));

  // LOGIN SUBMISSION HANDLERS
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (loginMethod === "email") {
      if (!loginEmail.trim()) {
        toast.error("Please enter your email address");
        return;
      }
      if (!isValidEmail(loginEmail)) {
        toast.error("Please enter a valid email address");
        return;
      }
      if (!loginPassword) {
        toast.error("Please enter your password");
        return;
      }
      // Password length minimum 4 to accommodate demo password "1234"
      if (loginPassword.length < 4) {
        toast.error("Password must be at least 4 characters");
        return;
      }

      // Check for Sreenandan farmer credentials or any valid email
      const isSreenandan = loginEmail.toLowerCase() === "ssreenandan200@gmail.com";
      const userName = isSreenandan ? "Sreenandan S" : "Farmer S";

      authLogin(loginEmail, "farmer", userName);

      toast.success("Welcome back to HarvestBridge!");
      setSuccessData({
        fullName: userName,
        role: "farmer",
        identifier: loginEmail,
        type: "login",
      });
    } else {
      // Mobile OTP Login
      const cleanPhone = loginPhone.replace(/\D/g, "");
      if (!cleanPhone) {
        toast.error("Please enter your mobile number");
        return;
      }
      if (!isValidPhone(cleanPhone)) {
        toast.error("Please enter a valid 10-digit mobile number");
        return;
      }

      setOtpTargetPhone(cleanPhone);
      setOtpPurpose("login");
      setIsOtpOpen(true);
      toast.info(`OTP sent to +91 ${cleanPhone}`);
    }
  };

  // Direct 1-click test login as Sreenandan (Farmer)
  const handleDirectFarmerLogin = () => {
    setLoginEmail("ssreenandan200@gmail.com");
    setLoginPassword("1234");
    authLogin("ssreenandan200@gmail.com", "farmer", "Sreenandan S", "+91 98450 12345");
    toast.success("Logged in as Farmer Sreenandan!");
    navigate("/dashboard");
  };

  // REGISTER SUBMISSION HANDLER
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!registerName.trim()) {
      toast.error("Please enter your full name");
      return;
    }

    // Mobile is strictly compulsory per user requirements!
    const cleanPhone = registerPhone.replace(/\D/g, "");
    if (!cleanPhone) {
      toast.error("Mobile number is required and compulsory!");
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }

    if (registerEmail.trim() && !isValidEmail(registerEmail)) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (!registerPassword) {
      toast.error("Please enter a password");
      return;
    }
    if (registerPassword.length < 4) {
      toast.error("Password must be at least 4 characters long");
      return;
    }

    if (!registerConfirmPassword) {
      toast.error("Please confirm your password");
      return;
    }

    if (registerPassword !== registerConfirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (!agreeTerms) {
      toast.error("Please agree to the Terms & Privacy Policy");
      return;
    }

    // Trigger OTP verification for the compulsory mobile number
    setOtpTargetPhone(cleanPhone);
    setOtpPurpose("register");
    setIsOtpOpen(true);
    toast.info(`Verification OTP sent to +91 ${cleanPhone}`);
  };

  // OTP Verified Callback
  const handleOtpVerified = () => {
    if (otpPurpose === "login") {
      authLogin(`+91 ${otpTargetPhone}`, "farmer", "Sreenandan S");
      toast.success("Mobile number verified successfully!");
      setSuccessData({
        fullName: "Sreenandan S",
        role: "farmer",
        identifier: `+91 ${otpTargetPhone}`,
        type: "login",
      });
    } else {
      authLogin(registerEmail || `+91 ${otpTargetPhone}`, registerRole, registerName);
      toast.success("Account created successfully!");
      setSuccessData({
        fullName: registerName,
        role: registerRole,
        identifier: `+91 ${otpTargetPhone}`,
        type: "register",
      });
    }
  };

  // Quick fill helper for testing
  const handleQuickDemoFill = () => {
    if (authMode === "login") {
      setLoginEmail("ssreenandan200@gmail.com");
      setLoginPassword("1234");
      toast.info("Filled Farmer credentials: ssreenandan200@gmail.com / 1234");
    } else {
      setRegisterName("Sreenandan S");
      setRegisterRole("farmer");
      setRegisterPhone("9845012345");
      setRegisterEmail("ssreenandan200@gmail.com");
      setRegisterPassword("1234");
      setRegisterConfirmPassword("1234");
      toast.info("Filled sample registration details");
    }
  };

  const passwordsMatch =
    registerPassword &&
    registerConfirmPassword &&
    registerPassword === registerConfirmPassword;

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f8faf8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors duration-200">
      {/* ================= LEFT SIDE: Forest Green Hero Banner ================= */}
      <div className="lg:w-[46%] xl:w-[44%] relative bg-[#1B5E38] dark:bg-[#113a24] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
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
        <div className="relative z-10 my-12 lg:my-0 space-y-6 max-w-lg">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {t.heroHeadline1}
            </h1>
            <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white/95 leading-tight">
              {t.heroHeadline2}
            </h1>
          </div>

          <p className="text-emerald-100/90 text-base sm:text-lg leading-relaxed font-normal">
            {t.heroSubtext}
          </p>

          {/* Key Trust Highlights */}
          <div className="pt-4 grid grid-cols-2 gap-3 text-xs sm:text-sm text-emerald-100/80">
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
        <div className="relative z-10 pt-4 border-t border-emerald-500/30 text-xs sm:text-sm text-emerald-200/90 font-medium">
          {t.footerQuote}
        </div>
      </div>

      {/* ================= RIGHT SIDE: Auth Card & Controls ================= */}
      <div className="flex-1 flex flex-col min-h-screen bg-[#F9FAF9] dark:bg-zinc-950 px-4 sm:px-8 py-6 sm:py-8 lg:py-10 overflow-y-auto">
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
            <button
              type="button"
              onClick={handleQuickDemoFill}
              title="Click to fill sample details"
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 underline underline-offset-2 hidden sm:inline-block"
            >
              Fill Farmer Demo
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Quick Access Banner for Farmer Login (ssreenandan200@gmail.com / 1234) */}
        <div className="w-full max-w-[480px] mx-auto mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-base">👨‍🌾</span>
            <div>
              <p className="font-extrabold text-[#1E5E3A] dark:text-emerald-300 leading-snug">
                Farmer Credentials Ready:
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-mono">
                ssreenandan200@gmail.com &bull; Pass: 1234
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={handleDirectFarmerLogin}
            size="sm"
            className="h-8 px-3 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white text-[11px] font-black shrink-0 flex items-center gap-1 shadow-xs"
          >
            <span>Login Now</span>
            <ArrowRight className="w-3 h-3" />
          </Button>
        </div>

        {/* Main Card */}
        <div className="w-full max-w-[480px] mx-auto my-auto bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-3xl p-6 sm:p-9 shadow-xl shadow-emerald-950/[0.03] transition-all">
          {/* Card Header */}
          <div className="mb-6">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#1E5E3A] dark:text-emerald-400">
              {t.welcomeSub}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {authMode === "login" ? t.welcomeBack : "Join Harvest Bridge"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {authMode === "login" ? t.loginSubtext : t.joinSubtext}
            </p>
          </div>

          {/* Pill Tabs: [ Login ] [ Register ] */}
          <div className="flex items-center justify-between gap-2 mb-6">
            <div className="grid grid-cols-2 p-1 bg-[#EEF2EE] dark:bg-zinc-800/80 rounded-2xl border border-zinc-200/60 dark:border-zinc-800 flex-1">
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className={`py-2 text-sm font-bold rounded-xl transition-all duration-150 ${
                  authMode === "login"
                    ? "bg-white dark:bg-zinc-900 text-[#1E5E3A] dark:text-emerald-400 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {t.loginTab}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className={`py-2 text-sm font-bold rounded-xl transition-all duration-150 ${
                  authMode === "register"
                    ? "bg-white dark:bg-zinc-900 text-[#1E5E3A] dark:text-emerald-400 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {t.registerTab}
              </button>
            </div>
            <SpeakerButton
              text={authMode === "login" ? t.loginTab : t.registerTab}
              lang={speechLang}
              size="sm"
            />
          </div>

          {/* ================= LOGIN FORM ================= */}
          {authMode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Method Selector: Email vs Mobile */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.receiveOtpThrough}
                  </label>
                  <SpeakerButton text={t.receiveOtpThrough} lang={speechLang} size="sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLoginMethod("email")}
                    className={`h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all border ${
                      loginMethod === "email"
                        ? "border-[#256c43] bg-emerald-50/80 dark:bg-emerald-950/40 text-[#1E5E3A] dark:text-emerald-300 shadow-2xs"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span>✉️</span>
                    <span>Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoginMethod("mobile")}
                    className={`h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all border ${
                      loginMethod === "mobile"
                        ? "border-[#256c43] bg-emerald-50/80 dark:bg-emerald-950/40 text-[#1E5E3A] dark:text-emerald-300 shadow-2xs"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span>📱</span>
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              {/* EMAIL METHOD: Email Address + Password -> "Login →" */}
              {loginMethod === "email" ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t.emailLabel}
                      </label>
                      <SpeakerButton text={t.emailLabel} lang={speechLang} size="sm" />
                    </div>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder={t.emailPlaceholder}
                        className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                          {t.passwordLabel}
                        </label>
                        <SpeakerButton text={t.passwordLabel} lang={speechLang} size="sm" />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toast.info("Password reset link will be sent to your email")
                        }
                        className="text-xs font-medium text-[#1E5E3A] dark:text-emerald-400 hover:underline"
                      >
                        {t.forgotPassword}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full h-11 px-3.5 pr-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* GREEN LOGIN BUTTON */}
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <Button
                      type="submit"
                      className="flex-1 h-12 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] active:scale-[0.99] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2"
                    >
                      <span>{t.btnLogin}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </Button>
                    <SpeakerButton text={t.btnLogin} lang={speechLang} size="sm" />
                  </div>
                </>
              ) : (
                /* MOBILE METHOD: Mobile Number -> "Get OTP →" */
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        {t.mobileLabel}
                      </label>
                      <SpeakerButton text={t.mobileLabel} lang={speechLang} size="sm" />
                    </div>
                    <div className="flex rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 overflow-hidden focus-within:ring-2 focus-within:ring-[#1E5E3A] dark:focus-within:ring-emerald-500 transition-all">
                      <div className="px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border-r border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                        <span>🇮🇳</span>
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        value={loginPhone}
                        onChange={(e) =>
                          setLoginPhone(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder={t.mobilePlaceholder}
                        className="flex-1 h-11 px-3.5 bg-transparent text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none"
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      We'll send a 6-digit verification code to this number.
                    </p>
                  </div>

                  {/* GREEN GET OTP BUTTON */}
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <Button
                      type="submit"
                      className="flex-1 h-12 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] active:scale-[0.99] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2"
                    >
                      <span>{t.btnGetOtp}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </Button>
                    <SpeakerButton text={t.btnGetOtp} lang={speechLang} size="sm" />
                  </div>
                </>
              )}

              {/* Switch to Register link */}
              <div className="pt-3 text-center text-xs text-zinc-600 dark:text-zinc-400">
                <span>{t.dontHaveAccount} </span>
                <button
                  type="button"
                  onClick={() => setAuthMode("register")}
                  className="font-bold text-[#1E5E3A] dark:text-emerald-400 hover:underline"
                >
                  {t.registerTab}
                </button>
              </div>
            </form>
          ) : (
            /* ================= REGISTER FORM ================= */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              {/* Full Name */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.fullNameLabel}
                  </label>
                  <SpeakerButton text={t.fullNameLabel} lang={speechLang} size="sm" />
                </div>
                <input
                  type="text"
                  required
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all"
                />
              </div>

              {/* Role Selection: Farmer vs Buyer */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.iAmA}
                  </label>
                  <SpeakerButton text={t.iAmA} lang={speechLang} size="sm" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRegisterRole("farmer")}
                    className={`h-10 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all border ${
                      registerRole === "farmer"
                        ? "border-[#256c43] bg-emerald-50/80 dark:bg-emerald-950/40 text-[#1E5E3A] dark:text-emerald-300 shadow-2xs"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50"
                    }`}
                  >
                    <span>👨‍🌾</span>
                    <span>{t.farmer}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegisterRole("buyer")}
                    className={`h-10 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all border ${
                      registerRole === "buyer"
                        ? "border-[#256c43] bg-emerald-50/80 dark:bg-emerald-950/40 text-[#1E5E3A] dark:text-emerald-300 shadow-2xs"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50"
                    }`}
                  >
                    <span>🛒</span>
                    <span>{t.buyer}</span>
                  </button>
                </div>
              </div>

              {/* Mobile Number (COMPULSORY per user requirements) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                      <span>{t.mobileLabel}</span>
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <SpeakerButton text={`${t.mobileLabel}. Compulsory.`} lang={speechLang} size="sm" />
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                    Compulsory
                  </span>
                </div>
                <div className="flex rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 overflow-hidden focus-within:ring-2 focus-within:ring-[#1E5E3A] dark:focus-within:ring-emerald-500 transition-all">
                  <div className="px-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border-r border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <span>🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={registerPhone}
                    onChange={(e) =>
                      setRegisterPhone(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder={t.mobilePlaceholder}
                    className="flex-1 h-10 px-3 bg-transparent text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Email Address (Input option) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.emailLabel}
                  </label>
                  <SpeakerButton text={t.emailLabel} lang={speechLang} size="sm" />
                </div>
                <input
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all"
                />
              </div>

              {/* Password Section */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.passwordLabel}
                  </label>
                  <SpeakerButton text={t.passwordLabel} lang={speechLang} size="sm" />
                </div>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    required
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder={t.passwordPlaceholder}
                    className="w-full h-10 px-3.5 pr-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowRegisterPassword(!showRegisterPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                  >
                    {showRegisterPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password Section */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {t.confirmPasswordLabel}
                  </label>
                  <SpeakerButton text={t.confirmPasswordLabel} lang={speechLang} size="sm" />
                </div>
                <div className="flex items-center justify-between">
                  {registerConfirmPassword && (
                    <span
                      className={`text-[11px] font-semibold flex items-center gap-1 ${
                        passwordsMatch
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-500"
                      }`}
                    >
                      {passwordsMatch ? (
                        <>
                          <Check className="w-3 h-3" /> Passwords match
                        </>
                      ) : (
                        <>
                          <X className="w-3 h-3" /> Doesn't match
                        </>
                      )}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showRegisterConfirmPassword ? "text" : "password"}
                    required
                    value={registerConfirmPassword}
                    onChange={(e) =>
                      setRegisterConfirmPassword(e.target.value)
                    }
                    placeholder={t.confirmPasswordPlaceholder}
                    className={`w-full h-10 px-3.5 pr-10 rounded-xl border ${
                      registerConfirmPassword && !passwordsMatch
                        ? "border-red-400 dark:border-red-500"
                        : "border-zinc-200 dark:border-zinc-700"
                    } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A] dark:focus:ring-emerald-500 transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowRegisterConfirmPassword(
                        !showRegisterConfirmPassword
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                  >
                    {showRegisterConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-2 pt-1">
                <Checkbox
                  id="agreeTerms"
                  checked={agreeTerms}
                  onCheckedChange={(checked) => setAgreeTerms(Boolean(checked))}
                  className="mt-0.5 rounded border-zinc-300 dark:border-zinc-600 data-[state=checked]:bg-[#1E5E3A] data-[state=checked]:border-[#1E5E3A]"
                />
                <label
                  htmlFor="agreeTerms"
                  className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug cursor-pointer select-none"
                >
                  {t.agreeTerms}
                </label>
              </div>

              {/* Register Submit Button */}
              <div className="pt-2 flex items-center justify-between gap-2">
                <Button
                  type="submit"
                  className="flex-1 h-12 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] active:scale-[0.99] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <span>{t.btnCreateAccount}</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </Button>
                <SpeakerButton text={t.btnCreateAccount} lang={speechLang} size="sm" />
              </div>

              {/* Already have account */}
              <div className="pt-2 text-center text-xs text-zinc-600 dark:text-zinc-400">
                <span>{t.alreadyHaveAccount} </span>
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className="font-bold text-[#1E5E3A] dark:text-emerald-400 hover:underline"
                >
                  {t.loginTab}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Small bottom footer note for mobile/small viewports */}
        <div className="w-full max-w-[480px] mx-auto text-center mt-6 text-xs text-zinc-400 dark:text-zinc-500">
          HarvestBridge &copy; {new Date().getFullYear()} &bull; Agri-Marketplace Platform
        </div>
      </div>

      {/* OTP Verification Dialog */}
      <OtpVerificationDialog
        isOpen={isOtpOpen}
        onClose={() => setIsOtpOpen(false)}
        mobileNumber={otpTargetPhone}
        purpose={otpPurpose}
        onSuccess={handleOtpVerified}
      />

      {/* Success Dialog */}
      <AuthSuccessDialog
        isOpen={Boolean(successData)}
        onClose={() => setSuccessData(null)}
        userData={successData}
      />
    </div>
  );
};

export default Index;
