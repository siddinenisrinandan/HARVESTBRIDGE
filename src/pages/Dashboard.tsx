import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Wheat,
  Plus,
  TrendingUp,
  MapPin,
  Camera,
  Layers,
  Scale,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Filter,
  ShoppingCart,
  Phone,
  User,
  Clock,
  Mic,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { Navbar } from "@/components/harvest-bridge/Navbar";
import { SellGoodsModal } from "@/components/harvest-bridge/SellGoodsModal";
import { BuyerMarketplace } from "@/components/harvest-bridge/BuyerMarketplace";
import { PriceRateBoard } from "@/components/harvest-bridge/PriceRateBoard";
import { KrishiAgent } from "@/components/harvest-bridge/KrishiAgent";
import { AgentAction } from "@/lib/agentApi";
import { useNavigate } from "react-router-dom";
import { SpeakerButton } from "@/components/harvest-bridge/SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

export const Dashboard: React.FC = () => {
  const { currentUser, role, listings, language } = useAuth();
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [agentCommand, setAgentCommand] = useState<{ seq: number; actions: AgentAction[] }>();
  const navigate = useNavigate();

  // Actions decided by Krishi AI (backend) while the floating panel is open
  const handleAgentActions = (actions: AgentAction[]) => {
    const formActions = actions.filter((a) => a.type === "fill_sell_form" || a.type === "submit_sell_form");
    if (actions.some((a) => a.type === "open_sell_form") || formActions.length) {
      setIsVoiceAssistantOpen(false); // the form has its own voice bar
      setIsSellModalOpen(true);
    }
    if (formActions.length) setAgentCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, actions: formActions }));
    const nav = actions.find((a) => a.type === "navigate");
    if (nav && nav.type === "navigate") {
      setIsVoiceAssistantOpen(false);
      navigate(nav.page === "dashboard" ? "/dashboard" : `/${nav.page}`);
    }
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
    <div className="min-h-screen bg-[#F8FAF8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors">
      <Navbar onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* ================= TOP WELCOME & ROLE HERO ================= */}
        {role === "farmer" && (
        <div className="bg-gradient-to-r from-[#1B5E38] via-[#164c2d] to-[#0f3821] rounded-3xl p-6 sm:p-9 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                  {role === "farmer" ? "👨‍🌾 Farmer Dashboard" : "🛒 Buyer Procurement Hub"}
                </span>
                <span className="text-emerald-300 text-xs font-semibold">
                  &bull; {currentUser?.farmerDetails?.district || "Mandya, Karnataka"}
                </span>
                <SpeakerButton
                  text={
                    role === "farmer"
                      ? `Welcome Farmer ${currentUser?.name || "Sreenandan"} to your HarvestBridge Dashboard. You can sell goods, check mandi prices, and talk with Krishi AI voice assistant.`
                      : `Welcome Buyer to the agricultural marketplace. Browse verified farmer harvests with GPS tracking.`
                  }
                  lang={speechLang}
                  size="sm"
                  className="text-emerald-200 hover:text-white"
                />
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                {role === "farmer"
                  ? `Welcome, ${currentUser?.name || "Sreenandan S"}!`
                  : `Wholesale Procurement Desk`}
              </h1>

              <p className="text-emerald-100/90 text-xs sm:text-sm leading-relaxed">
                {role === "farmer"
                  ? "Sell your harvested crops with visual box selection, bag counts, camera photos, and GPS location. Get instant SMS alerts when buyers send orders."
                  : "Direct farm-gate sourcing for rice, wheat, fruits, seafood, and vegetables. Verified grain quality and direct farmer communication."}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {role === "farmer" ? (
                <>
                  <Button
                    onClick={() => setIsSellModalOpen(true)}
                    className="h-12 px-6 rounded-2xl bg-white hover:bg-emerald-50 text-[#1B5E38] font-black text-sm shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-5 h-5 stroke-[3]" />
                    <span>Sell Harvest Goods</span>
                  </Button>

                  <Button
                    onClick={() => setIsVoiceAssistantOpen(true)}
                    variant="outline"
                    className="h-12 px-5 rounded-2xl border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-xs backdrop-blur-xs flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>Talk to Krishi AI</span>
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-2.5 rounded-2xl text-xs">
                    <div className="text-emerald-200 text-[10px] uppercase font-bold">Available Lots</div>
                    <div className="text-lg font-black">{listings.length} Farm Batches</div>
                  </div>
                  <Button
                    onClick={() => {
                      const el = document.getElementById("buyer-catalog");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="h-12 px-5 rounded-2xl bg-white text-[#1B5E38] font-black text-xs shadow-md"
                  >
                    <span>Browse All Lots</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {/* ================= FARMER VIEW CONTENT ================= */}
        {role === "farmer" ? (
          <>
            {/* Quick Key Metrics / Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Total Harvest Sold</span>
                  <Scale className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {currentUser?.farmerDetails?.totalHarvestSoldTonnes || 48.5} Tonnes
                </div>
                <div className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Farm Delivery
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Active Goods on Quest</span>
                  <Wheat className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {listings.length} Lots Live
                </div>
                <div className="text-[11px] text-zinc-500">
                  Rice, Wheat & Mangoes
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Buyer Requests & SMS</span>
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  14 Inquiries
                </div>
                <div className="text-[11px] text-blue-600 font-bold">
                  Instant SMS to +91 9845012345
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Total Realized Revenue</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400">
                  {currentUser?.farmerDetails?.totalSalesFormatted || "₹ 5,85,000"}
                </div>
                <div className="text-[11px] text-zinc-400">
                  Direct Bank & UPI Transfer
                </div>
              </div>
            </div>

            {/* ================= SECTION 1: MY ACTIVE GOODS & BUYER QUESTS ================= */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌾</span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                      My Listed Goods & Buyer Quests
                    </h2>
                    <SpeakerButton
                      text="My Listed Goods and Buyer Quests. Review your active harvest listings, bag counts, photos and buyer order requests."
                      lang={speechLang}
                      size="sm"
                    />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Live products available to verified buyers with camera photos, bag counts, and SMS alert linkage.
                  </p>
                </div>

                <Button
                  onClick={() => setIsSellModalOpen(true)}
                  className="rounded-xl h-10 px-4 bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>List New Harvest</span>
                </Button>
              </div>

              {/* Grid of Farmer Listings */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {listings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div>
                      {/* Top Images: Bag Photo with Camera Badge */}
                      <div className="relative h-44 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                        <img
                          src={item.bagImage}
                          alt={item.cropName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-[10px] font-bold text-white">
                          <Camera className="w-3 h-3 text-emerald-400" />
                          <span>Camera Bag Verified</span>
                        </div>

                        <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-emerald-600 text-[10px] font-bold text-white shadow-xs">
                          {item.qualityGrade.split(" - ")[0]}
                        </div>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-2.5 py-1 rounded-xl bg-black/75 backdrop-blur-xs text-white text-[10px]">
                          <span className="flex items-center gap-1 truncate max-w-[70%]">
                            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{item.farmerLocation}</span>
                          </span>
                          <span className="text-emerald-300 font-mono">
                            {item.gpsCoordinates ? "GPS OK" : "Reg Farm"}
                          </span>
                        </div>
                      </div>

                      {/* Title & Variety */}
                      <div className="mt-3.5 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 leading-tight">
                            {item.cropName}
                          </h3>
                          <span className="text-xs font-black text-[#1E5E3A] dark:text-emerald-400 whitespace-nowrap">
                            ₹{item.expectedPricePerQuintal.toLocaleString("en-IN")}/Q
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item.variety}
                        </p>
                      </div>

                      {/* Bags and Tonnes specs */}
                      <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-700/60 text-xs">
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Total Bags:</span>
                          <span className="font-extrabold text-zinc-800 dark:text-zinc-200">
                            {item.bagCount} Bags ({item.bagWeightKg}kg ea)
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Quantity:</span>
                          <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                            {item.totalTonnes} Tonnes ({item.totalQuantityKg.toLocaleString("en-IN")} kg)
                          </span>
                        </div>
                      </div>

                      {/* Notes / Quality */}
                      {item.notes && (
                        <p className="mt-2.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>

                    {/* Bottom Status & Buyer SMS alert */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="font-bold text-zinc-700 dark:text-zinc-300">
                          {item.buyerRequestsCount} Buyer Quests
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg">
                        <MessageSquare className="w-3 h-3" />
                        <span>SMS Alert Linked</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ================= SECTION 2: LIVE MANDI PRICE RATES ================= */}
            <PriceRateBoard />

            {/* ================= SECTION 3: AI VOICE HELPER BANNER ================= */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-[#14472b] text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20">
                  <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold">
                      Krishi AI Voice Navigation (अपनी भाषा में बोलें और सुनें)
                    </h3>
                    <SpeakerButton
                      text="Need help? Click the AI Voice Assistant to guide you through selling goods, checking prices, and navigating your farm dashboard in your mother tongue."
                      lang={speechLang}
                      size="sm"
                      className="text-emerald-200"
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
                    Hear daily market price audio, walk step-by-step through crop listing, and receive voice navigation in Hindi, Telugu, Punjabi, Marathi, Gujarati, Tamil, or English.
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setIsVoiceAssistantOpen(true)}
                className="h-11 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow-md shrink-0 flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                <span>Open Voice Guide</span>
              </Button>
            </div>
          </>
        ) : (
          <BuyerMarketplace />
        )}
      </main>

      {/* ================= SELL GOODS MODAL ================= */}
      <SellGoodsModal
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        agentCommand={agentCommand}
      />

      {/* ================= KRISHI AI AGENT (Gemini backend) ================= */}
      {isVoiceAssistantOpen && (
        <KrishiAgent
          variant="panel"
          screen={isSellModalOpen ? "sell_form" : "dashboard"}
          onActions={handleAgentActions}
          onClose={() => setIsVoiceAssistantOpen(false)}
        />
      )}

    </div>
  );
};
